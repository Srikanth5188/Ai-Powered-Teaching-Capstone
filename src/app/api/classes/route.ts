import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import Class from '@/lib/db/models/Class';
import Subject from '@/lib/db/models/Subject';
import { getAuthUser } from '@/lib/jwt';

// GET classes (filtered by user type)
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
    
    let classes;
    
    if (authUser.user_type === 'admin') {
      // Admin can see all classes
      classes = await Class.find({})
        .populate('subject_id', 'name description')
        .populate('teacher_id', 'name email')
        .sort({ created_at: -1 });
    } else if (authUser.user_type === 'teacher') {
      // Teachers see their own classes
      classes = await Class.find({ teacher_id: authUser._id })
        .populate('subject_id', 'name description')
        .sort({ created_at: -1 });
    } else {
      // Students see classes they're enrolled in
      classes = await Class.find({ students: authUser._id })
        .populate('subject_id', 'name description')
        .populate('teacher_id', 'name email')
        .sort({ created_at: -1 });
    }
    
    return NextResponse.json({ classes });
    
  } catch (error) {
    console.error('Get classes error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST create a new class (teacher only)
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
    const { subject_id, class_name, description, grade_level } = body;
    
    if (!subject_id || !class_name || !grade_level) {
      return NextResponse.json(
        { error: 'Subject ID, class name, and grade level are required' },
        { status: 400 }
      );
    }

    // Validate grade level is between 1-12
    const gradeNum = parseInt(grade_level);
    if (isNaN(gradeNum) || gradeNum < 1 || gradeNum > 12) {
      return NextResponse.json(
        { error: 'Grade level must be between 1 and 12' },
        { status: 400 }
      );
    }
    
    // Verify subject exists
    const subject = await Subject.findById(subject_id);
    if (!subject) {
      return NextResponse.json(
        { error: 'Subject not found' },
        { status: 404 }
      );
    }
    
    const newClass = await Class.create({
      teacher_id: authUser._id,
      teacher_name: authUser.name,
      subject_id,
      class_name,
      description: description || '',
      grade_level: gradeNum,
      students: [],
    });
    
    const populatedClass = await Class.findById(newClass._id)
      .populate('subject_id', 'name description');
    
    return NextResponse.json({ class: populatedClass }, { status: 201 });
    
  } catch (error: any) {
    console.error('Create class error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
