import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import JoinRequest from '@/lib/db/models/JoinRequest';
import Class from '@/lib/db/models/Class';
import { getAuthUser } from '@/lib/jwt';

// GET join requests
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
    
    let requests;
    
    if (authUser.user_type === 'teacher') {
      // Teachers see requests sent to them
      requests = await JoinRequest.find({ teacher_id: authUser._id })
        .populate('student_id', 'name email grade_level')
        .populate('subject_id', 'name')
        .populate('class_id', 'class_name grade_level')
        .sort({ created_at: -1 });
    } else if (authUser.user_type === 'student') {
      // Students see their own requests
      requests = await JoinRequest.find({ student_id: authUser._id })
        .populate('teacher_id', 'name email')
        .populate('subject_id', 'name')
        .populate('class_id', 'class_name grade_level')
        .sort({ created_at: -1 });
    } else {
      // Admin sees all
      requests = await JoinRequest.find({})
        .populate('student_id', 'name email grade_level')
        .populate('teacher_id', 'name email')
        .populate('subject_id', 'name')
        .populate('class_id', 'class_name grade_level')
        .sort({ created_at: -1 });
    }
    
    return NextResponse.json({ requests });
    
  } catch (error) {
    console.error('Get join requests error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST create a join request (student only)
export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser || authUser.user_type !== 'student') {
      return NextResponse.json(
        { error: 'Unauthorized. Student access required.' },
        { status: 403 }
      );
    }
    
    await dbConnect();
    
    const body = await request.json();
    const { class_id } = body;
    
    if (!class_id) {
      return NextResponse.json(
        { error: 'Class ID is required' },
        { status: 400 }
      );
    }
    
    // Get class details
    const classData = await Class.findById(class_id);
    if (!classData) {
      return NextResponse.json(
        { error: 'Class not found' },
        { status: 404 }
      );
    }
    
    // Check if student is already enrolled
    if (classData.students.includes(authUser._id)) {
      return NextResponse.json(
        { error: 'You are already enrolled in this class' },
        { status: 400 }
      );
    }
    
    // Check if there's already a pending request
    const existingRequest = await JoinRequest.findOne({
      student_id: authUser._id,
      class_id: class_id,
      status: 'pending',
    });
    
    if (existingRequest) {
      return NextResponse.json(
        { error: 'You already have a pending request for this class' },
        { status: 400 }
      );
    }
    
    const joinRequest = await JoinRequest.create({
      student_id: authUser._id,
      teacher_id: classData.teacher_id,
      subject_id: classData.subject_id,
      class_id: class_id,
      student_name: authUser.name,
      student_email: authUser.email,
      status: 'pending',
    });
    
    return NextResponse.json({ request: joinRequest }, { status: 201 });
    
  } catch (error) {
    console.error('Create join request error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
