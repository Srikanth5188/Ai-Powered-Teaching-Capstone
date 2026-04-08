import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import Test from '@/lib/db/models/Test';
import TestSubmission from '@/lib/db/models/TestSubmission';
import { getAuthUser } from '@/lib/jwt';

// POST - Publish test results (makes results visible to students)
export async function POST(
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
    
    if (authUser.user_type !== 'teacher' && authUser.user_type !== 'admin') {
      return NextResponse.json(
        { error: 'Teacher access required' },
        { status: 403 }
      );
    }
    
    const { testId } = await params;
    
    await dbConnect();
    
    const test = await Test.findById(testId);
    
    if (!test) {
      return NextResponse.json(
        { error: 'Test not found' },
        { status: 404 }
      );
    }
    
    // Verify teacher owns this test
    if (authUser.user_type === 'teacher' && test.teacher_id.toString() !== authUser._id.toString()) {
      return NextResponse.json(
        { error: 'You can only publish results for your own tests' },
        { status: 403 }
      );
    }
    
    // Check if deadline has passed
    if (new Date() < test.deadline) {
      return NextResponse.json(
        { error: 'Cannot publish results before deadline' },
        { status: 400 }
      );
    }
    
    // Check if all submissions with long_answer questions are evaluated
    const submissions = await TestSubmission.find({ test_id: testId });
    const hasLongAnswer = test.questions.some(q => q.question_type === 'long_answer' || q.question_type === 'short_answer');
    
    if (hasLongAnswer) {
      const unevaluated = submissions.filter(s => s.status !== 'evaluated');
      if (unevaluated.length > 0) {
        return NextResponse.json(
          { 
            error: 'Please evaluate all submissions before publishing results',
            unevaluatedCount: unevaluated.length
          },
          { status: 400 }
        );
      }
    }
    
    // Publish results
    test.results_published = true;
    test.results_published_at = new Date();
    await test.save();
    
    return NextResponse.json({
      message: 'Results published successfully',
      test: {
        _id: test._id,
        title: test.title,
        results_published: true,
        results_published_at: test.results_published_at
      }
    });
    
  } catch (error) {
    console.error('Publish results error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE - Unpublish test results
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ testId: string }> }
) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser || (authUser.user_type !== 'teacher' && authUser.user_type !== 'admin')) {
      return NextResponse.json(
        { error: 'Teacher access required' },
        { status: 403 }
      );
    }
    
    const { testId } = await params;
    
    await dbConnect();
    
    const test = await Test.findById(testId);
    
    if (!test) {
      return NextResponse.json(
        { error: 'Test not found' },
        { status: 404 }
      );
    }
    
    if (authUser.user_type === 'teacher' && test.teacher_id.toString() !== authUser._id.toString()) {
      return NextResponse.json(
        { error: 'You can only unpublish results for your own tests' },
        { status: 403 }
      );
    }
    
    test.results_published = false;
    test.results_published_at = undefined;
    await test.save();
    
    return NextResponse.json({
      message: 'Results unpublished',
      test: {
        _id: test._id,
        title: test.title,
        results_published: false
      }
    });
    
  } catch (error) {
    console.error('Unpublish results error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
