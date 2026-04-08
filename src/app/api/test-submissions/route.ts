import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import TestSubmission from '@/lib/db/models/TestSubmission';
import Test from '@/lib/db/models/Test';
import Class from '@/lib/db/models/Class';
import { getAuthUser } from '@/lib/jwt';

// GET test submissions (for teachers)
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
    
    const { searchParams } = new URL(request.url);
    const classId = searchParams.get('class_id');
    const testId = searchParams.get('test_id');
    
    let submissions;
    
    if (authUser.user_type === 'teacher') {
      // Get tests created by this teacher
      const teacherTests = await Test.find({ teacher_id: authUser._id }).select('_id');
      const testIds = teacherTests.map(t => t._id);
      
      let query: any = { test_id: { $in: testIds } };
      
      if (classId) {
        query.class_id = classId;
      }
      
      if (testId) {
        query.test_id = testId;
      }
      
      submissions = await TestSubmission.find(query)
        .populate('test_id', 'title total_marks deadline results_published questions')
        .populate('student_id', 'name email')
        .populate('class_id', 'class_name')
        .sort({ submitted_at: -1 });
        
    } else if (authUser.user_type === 'admin') {
      let query: any = {};
      
      if (classId) {
        query.class_id = classId;
      }
      
      if (testId) {
        query.test_id = testId;
      }
      
      submissions = await TestSubmission.find(query)
        .populate('test_id', 'title total_marks deadline results_published questions')
        .populate('student_id', 'name email')
        .populate('class_id', 'class_name')
        .sort({ submitted_at: -1 });
    } else {
      return NextResponse.json(
        { error: 'Unauthorized. Teacher or admin access required.' },
        { status: 403 }
      );
    }
    
    return NextResponse.json({ submissions });
    
  } catch (error) {
    console.error('Get submissions error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
