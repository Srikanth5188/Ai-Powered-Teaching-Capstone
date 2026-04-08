import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import Test from '@/lib/db/models/Test';
import TestSubmission from '@/lib/db/models/TestSubmission';
import { getAuthUser } from '@/lib/jwt';

// GET - Get submission results for a test
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ testId: string }> }
) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    await dbConnect();
    const { testId } = await params;
    
    const test = await Test.findById(testId)
      .populate('class_id', 'class_name')
      .populate('subject_id', 'name')
      .populate('teacher_id', 'name');
    
    if (!test) {
      return NextResponse.json(
        { error: 'Test not found' },
        { status: 404 }
      );
    }
    
    if (authUser.user_type === 'student') {
      // Get student's own submission
      const submission = await TestSubmission.findOne({
        test_id: testId,
        student_id: authUser._id
      });
      
      if (!submission) {
        return NextResponse.json(
          { error: 'No submission found' },
          { status: 404 }
        );
      }
      
      // Check if results are published by teacher
      if (!test.results_published) {
        return NextResponse.json({
          test: {
            title: test.title,
            total_marks: test.total_marks,
          },
          submission: {
            status: submission.status,
            submitted_at: submission.submitted_at,
          },
          results_pending: true,
          message: 'Results have not been published yet. Please wait for your teacher to publish the results.'
        });
      }
      
      // Only show results if evaluated AND results are published
      if (submission.status !== 'evaluated') {
        return NextResponse.json({
          test: {
            title: test.title,
            total_marks: test.total_marks,
          },
          submission: {
            status: submission.status,
            submitted_at: submission.submitted_at,
          },
          message: 'Your test is under evaluation. Results will be available once the teacher completes grading.'
        });
      }
      
      // Return full results with questions and answers
      const questionsWithAnswers = test.questions.map((q, idx) => {
        const studentAnswer = submission.answers.find(a => a.question_index === idx);
        return {
          question: q.question,
          question_type: q.question_type,
          options: q.options,
          correct_answer: q.correct_answer,
          marks: q.marks,
          student_answer: studentAnswer?.answer || 'Not answered',
          marks_obtained: studentAnswer?.marks_obtained ?? 0,
          feedback: studentAnswer?.feedback,
        };
      });
      
      return NextResponse.json({
        test: {
          title: test.title,
          description: test.description,
          total_marks: test.total_marks,
          class_name: (test.class_id as any).class_name,
          subject_name: (test.subject_id as any)?.name,
        },
        submission: {
          status: submission.status,
          total_marks_obtained: submission.total_marks_obtained,
          percentage: submission.percentage,
          submitted_at: submission.submitted_at,
          evaluated_at: submission.evaluated_at,
          teacher_remarks: submission.teacher_remarks,
        },
        questions: questionsWithAnswers
      });
    }
    
    // For teachers - get all submissions for this test
    if (authUser.user_type === 'teacher') {
      if (test.teacher_id.toString() !== authUser._id.toString()) {
        return NextResponse.json(
          { error: 'You can only view results for your own tests' },
          { status: 403 }
        );
      }
      
      const submissions = await TestSubmission.find({ test_id: testId })
        .populate('student_id', 'name email')
        .sort({ submitted_at: -1 });
      
      return NextResponse.json({
        test,
        submissions
      });
    }
    
    return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    
  } catch (error) {
    console.error('Get test results error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
