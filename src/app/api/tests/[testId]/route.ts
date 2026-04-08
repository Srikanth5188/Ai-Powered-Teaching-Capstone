import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import Test from '@/lib/db/models/Test';
import TestSubmission from '@/lib/db/models/TestSubmission';
import Class from '@/lib/db/models/Class';
import { getAuthUser } from '@/lib/jwt';

// GET a specific test with questions for taking it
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
      .populate('class_id', 'class_name teacher_name students')
      .populate('subject_id', 'name')
      .populate('teacher_id', 'name email');
    
    if (!test) {
      return NextResponse.json(
        { error: 'Test not found' },
        { status: 404 }
      );
    }
    
    // For students, verify they're enrolled in the class
    if (authUser.user_type === 'student') {
      const classData = test.class_id as any;
      const isEnrolled = classData.students?.some(
        (s: any) => s.toString() === authUser._id.toString()
      );
      
      if (!isEnrolled) {
        return NextResponse.json(
          { error: 'You are not enrolled in this class' },
          { status: 403 }
        );
      }
      
      // Get or create submission
      let submission = await TestSubmission.findOne({
        test_id: testId,
        student_id: authUser._id
      });
      
      // Don't show correct answers to students
      const testData = test.toObject();
      testData.questions = testData.questions.map(q => ({
        ...q,
        correct_answer: undefined // Hide correct answers
      }));
      
      return NextResponse.json({ 
        test: testData,
        submission: submission || null
      });
    }
    
    // Teachers and admins can see full test
    return NextResponse.json({ test });
    
  } catch (error) {
    console.error('Get test error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Submit answers for a test (students only)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ testId: string }> }
) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser || authUser.user_type !== 'student') {
      return NextResponse.json(
        { error: 'Unauthorized. Student access required.' },
        { status: 403 }
      );
    }
    
    await dbConnect();
    const { testId } = await params;
    
    const body = await request.json();
    const { answers, action } = body; // action: 'save' | 'submit'
    
    const test = await Test.findById(testId).populate('class_id');
    
    if (!test) {
      return NextResponse.json(
        { error: 'Test not found' },
        { status: 404 }
      );
    }
    
    // Check deadline
    if (new Date() > new Date(test.deadline)) {
      return NextResponse.json(
        { error: 'Test deadline has passed' },
        { status: 400 }
      );
    }
    
    // Check if already submitted
    let submission = await TestSubmission.findOne({
      test_id: testId,
      student_id: authUser._id
    });
    
    if (submission && submission.status === 'submitted') {
      return NextResponse.json(
        { error: 'You have already submitted this test' },
        { status: 400 }
      );
    }
    
    if (!submission) {
      submission = new TestSubmission({
        test_id: testId,
        student_id: authUser._id,
        class_id: test.class_id,
        answers: [],
        status: 'in_progress',
        started_at: new Date(),
      });
    }
    
    // Update answers
    submission.answers = answers.map((a: any, idx: number) => ({
      question_index: idx,
      answer: a.answer || '',
    }));
    
    if (action === 'submit') {
      submission.status = 'submitted';
      submission.submitted_at = new Date();
      
      // Auto-grade MCQ and true/false questions
      let autoGradedMarks = 0;
      let needsManualGrading = false;
      
      test.questions.forEach((question, idx) => {
        const studentAnswer = submission!.answers.find(a => a.question_index === idx);
        
        if (question.question_type === 'mcq' || question.question_type === 'true_false') {
          if (studentAnswer && question.correct_answer) {
            if (studentAnswer.answer.toLowerCase().trim() === question.correct_answer.toLowerCase().trim()) {
              studentAnswer.marks_obtained = question.marks;
              autoGradedMarks += question.marks;
            } else {
              studentAnswer.marks_obtained = 0;
            }
          }
        } else {
          // Short answer and long answer need manual grading
          needsManualGrading = true;
        }
      });
      
      submission.total_marks_obtained = autoGradedMarks;
      
      // If all questions are auto-gradable, mark as evaluated
      if (!needsManualGrading) {
        submission.status = 'evaluated';
        submission.evaluated_at = new Date();
        submission.percentage = (autoGradedMarks / test.total_marks) * 100;
      } else {
        submission.status = 'submitted'; // Wait for teacher evaluation
      }
    }
    
    await submission.save();
    
    return NextResponse.json({
      message: action === 'submit' ? 'Test submitted successfully' : 'Answers saved',
      submission
    });
    
  } catch (error) {
    console.error('Submit test error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT - Update a test (teachers only)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ testId: string }> }
) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser || authUser.user_type !== 'teacher') {
      return NextResponse.json(
        { error: 'Unauthorized. Teacher access required.' },
        { status: 403 }
      );
    }
    
    await dbConnect();
    const { testId } = await params;
    
    const test = await Test.findById(testId);
    
    if (!test) {
      return NextResponse.json(
        { error: 'Test not found' },
        { status: 404 }
      );
    }
    
    // Verify teacher owns this test
    if (test.teacher_id.toString() !== authUser._id.toString()) {
      return NextResponse.json(
        { error: 'You can only update your own tests' },
        { status: 403 }
      );
    }
    
    const body = await request.json();
    const { title, description, questions, duration_minutes, deadline, is_published } = body;
    
    // Update fields if provided
    if (title !== undefined) test.title = title;
    if (description !== undefined) test.description = description;
    if (questions !== undefined) {
      test.questions = questions;
      test.total_marks = questions.reduce((sum: number, q: any) => sum + (q.marks || 1), 0);
    }
    if (duration_minutes !== undefined) test.duration_minutes = duration_minutes;
    if (deadline !== undefined) test.deadline = new Date(deadline);
    if (is_published !== undefined) test.is_published = is_published;
    
    await test.save();
    
    return NextResponse.json({
      message: 'Test updated successfully',
      test
    });
    
  } catch (error) {
    console.error('Update test error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE - Delete a test (teachers only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ testId: string }> }
) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser || authUser.user_type !== 'teacher') {
      return NextResponse.json(
        { error: 'Unauthorized. Teacher access required.' },
        { status: 403 }
      );
    }
    
    await dbConnect();
    const { testId } = await params;
    
    const test = await Test.findById(testId);
    
    if (!test) {
      return NextResponse.json(
        { error: 'Test not found' },
        { status: 404 }
      );
    }
    
    // Verify teacher owns this test
    if (test.teacher_id.toString() !== authUser._id.toString()) {
      return NextResponse.json(
        { error: 'You can only delete your own tests' },
        { status: 403 }
      );
    }
    
    // Delete all submissions for this test
    await TestSubmission.deleteMany({ test_id: testId });
    
    // Delete the test
    await Test.findByIdAndDelete(testId);
    
    return NextResponse.json({
      message: 'Test and all submissions deleted successfully'
    });
    
  } catch (error) {
    console.error('Delete test error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
