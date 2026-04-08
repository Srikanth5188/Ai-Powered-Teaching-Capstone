import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import Test from '@/lib/db/models/Test';
import TestSubmission from '@/lib/db/models/TestSubmission';
import Class from '@/lib/db/models/Class';
import { getAuthUser } from '@/lib/jwt';

// GET tests for a student (based on enrolled classes)
export async function GET(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    await dbConnect();
    
    if (authUser.user_type === 'student') {
      // Get classes student is enrolled in
      const enrolledClasses = await Class.find({
        students: authUser._id
      }).select('_id');
      
      const classIds = enrolledClasses.map(c => c._id);
      
      // Get all published tests for those classes
      const tests = await Test.find({
        class_id: { $in: classIds },
        is_published: true
      })
        .populate('class_id', 'class_name teacher_name')
        .populate('subject_id', 'name')
        .populate('teacher_id', 'name email')
        .sort({ deadline: 1 });
      
      // Get student's submissions for these tests
      const submissions = await TestSubmission.find({
        student_id: authUser._id,
        test_id: { $in: tests.map(t => t._id) }
      });
      
      // Map submissions by test_id for easy lookup
      const submissionMap = new Map(
        submissions.map(s => [s.test_id.toString(), s])
      );
      
      // Enrich tests with submission status - HIDE RESULTS IF NOT PUBLISHED
      const testsWithStatus = tests.map(test => {
        const submission = submissionMap.get(test._id.toString());
        const resultsPublished = test.results_published === true;
        
        return {
          ...test.toObject(),
          results_published: resultsPublished,
          submission: submission ? {
            _id: submission._id,
            status: submission.status,
            submitted_at: submission.submitted_at,
            // Only show marks if results are published
            total_marks_obtained: resultsPublished ? submission.total_marks_obtained : null,
            percentage: resultsPublished ? submission.percentage : null,
            evaluated_at: resultsPublished ? submission.evaluated_at : null,
            results_pending: !resultsPublished
          } : null
        };
      });
      
      return NextResponse.json({ tests: testsWithStatus });
    }
    
    // For teachers - get tests they created with results_published field
    if (authUser.user_type === 'teacher') {
      const tests = await Test.find({ teacher_id: authUser._id })
        .select('+results_published +results_published_at')
        .populate('class_id', 'class_name')
        .populate('subject_id', 'name')
        .sort({ created_at: -1 });
      
      return NextResponse.json({ tests });
    }
    
    // For admin - get all tests
    if (authUser.user_type === 'admin') {
      const tests = await Test.find({})
        .select('+results_published +results_published_at')
        .populate('class_id', 'class_name')
        .populate('subject_id', 'name')
        .populate('teacher_id', 'name')
        .sort({ created_at: -1 });
      
      return NextResponse.json({ tests });
    }
    
    return NextResponse.json({ tests: [] });
    
  } catch (error) {
    console.error('Get tests error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Create a new test (teachers only)
export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser || authUser.user_type !== 'teacher') {
      return NextResponse.json(
        { error: 'Unauthorized. Teacher access required.' },
        { status: 403 }
      );
    }
    
    await dbConnect();
    
    const body = await request.json();
    const { title, description, class_id, subject_id, questions, duration_minutes, deadline, is_published } = body;
    
    if (!title || !class_id || !questions || questions.length === 0 || !deadline) {
      return NextResponse.json(
        { error: 'Missing required fields: title, class_id, questions, deadline' },
        { status: 400 }
      );
    }
    
    // Verify teacher owns this class
    const classDoc = await Class.findById(class_id);
    if (!classDoc || classDoc.teacher_id.toString() !== authUser._id.toString()) {
      return NextResponse.json(
        { error: 'You can only create tests for your own classes' },
        { status: 403 }
      );
    }
    
    const test = new Test({
      title,
      description,
      class_id,
      teacher_id: authUser._id,
      subject_id: subject_id || classDoc.subject_id,
      questions,
      duration_minutes: duration_minutes || 60,
      deadline: new Date(deadline),
      is_published: is_published || false,
    });
    
    await test.save();
    
    return NextResponse.json({
      message: 'Test created successfully',
      test
    }, { status: 201 });
    
  } catch (error) {
    console.error('Create test error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
