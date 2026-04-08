import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import TestSubmission from '@/lib/db/models/TestSubmission';
import Test from '@/lib/db/models/Test';
import { getAuthUser } from '@/lib/jwt';

// PUT - Evaluate a submission (grade long answer questions)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    if (authUser.user_type !== 'teacher' && authUser.user_type !== 'admin') {
      return NextResponse.json(
        { error: 'Teacher access required' },
        { status: 403 }
      );
    }
    
    const { id } = await params;
    const body = await request.json();
    const { answers, teacher_remarks } = body;
    
    await dbConnect();
    
    const submission = await TestSubmission.findById(id).populate('test_id');
    
    if (!submission) {
      return NextResponse.json(
        { error: 'Submission not found' },
        { status: 404 }
      );
    }
    
    // Verify teacher owns this test (for teachers)
    const test = submission.test_id as any;
    if (authUser.user_type === 'teacher' && test.teacher_id.toString() !== authUser._id.toString()) {
      return NextResponse.json(
        { error: 'You can only evaluate your own tests' },
        { status: 403 }
      );
    }
    
    // Update answers with marks and feedback
    if (answers && Array.isArray(answers)) {
      answers.forEach((update: { question_index: number; marks_obtained: number; feedback?: string }) => {
        const answerIdx = submission.answers.findIndex(a => a.question_index === update.question_index);
        if (answerIdx >= 0) {
          submission.answers[answerIdx].marks_obtained = update.marks_obtained;
          if (update.feedback) {
            submission.answers[answerIdx].feedback = update.feedback;
          }
        }
      });
    }
    
    // Calculate total marks
    const totalMarksObtained = submission.answers.reduce((sum, a) => sum + (a.marks_obtained || 0), 0);
    submission.total_marks_obtained = totalMarksObtained;
    submission.percentage = test.total_marks > 0 
      ? Math.round((totalMarksObtained / test.total_marks) * 100)
      : 0;
    
    // Update status and evaluation info
    submission.status = 'evaluated';
    submission.evaluated_at = new Date();
    submission.evaluated_by = authUser._id;
    
    if (teacher_remarks) {
      submission.teacher_remarks = teacher_remarks;
    }
    
    await submission.save();
    
    const updatedSubmission = await TestSubmission.findById(id)
      .populate('test_id', 'title total_marks questions')
      .populate('student_id', 'name email');
    
    return NextResponse.json({
      message: 'Submission evaluated successfully',
      submission: updatedSubmission
    });
    
  } catch (error) {
    console.error('Evaluate submission error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
