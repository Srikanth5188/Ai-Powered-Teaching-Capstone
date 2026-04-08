import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import Class from '@/lib/db/models/Class';
import { getAuthUser } from '@/lib/jwt';

// GET single class with details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const authUser = await getAuthUser(request);
    
    if (!authUser) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    await dbConnect();
    
    const classData = await Class.findById(id)
      .populate('subject_id', 'name description')
      .populate('teacher_id', 'name email')
      .populate('students', 'name email');
    
    if (!classData) {
      return NextResponse.json(
        { error: 'Class not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({ class: classData });
    
  } catch (error) {
    console.error('Get class error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT update class (teacher who owns it)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const authUser = await getAuthUser(request);
    
    if (!authUser) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    await dbConnect();
    
    const classData = await Class.findById(id);
    
    if (!classData) {
      return NextResponse.json(
        { error: 'Class not found' },
        { status: 404 }
      );
    }
    
    // Check if user is the teacher of this class or admin
    if (classData.teacher_id.toString() !== authUser._id.toString() && authUser.user_type !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized. You can only edit your own classes.' },
        { status: 403 }
      );
    }
    
    const body = await request.json();
    const { class_name, description } = body;
    
    const updateData: any = {};
    if (class_name) updateData.class_name = class_name;
    if (description !== undefined) updateData.description = description;
    
    const updatedClass = await Class.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate('subject_id', 'name description');
    
    return NextResponse.json({ class: updatedClass });
    
  } catch (error) {
    console.error('Update class error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE class (teacher who owns it or admin)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const authUser = await getAuthUser(request);
    
    if (!authUser) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    await dbConnect();
    
    const classData = await Class.findById(id);
    
    if (!classData) {
      return NextResponse.json(
        { error: 'Class not found' },
        { status: 404 }
      );
    }
    
    // Check if user is the teacher of this class or admin
    if (classData.teacher_id.toString() !== authUser._id.toString() && authUser.user_type !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized. You can only delete your own classes.' },
        { status: 403 }
      );
    }
    
    await Class.findByIdAndDelete(id);
    
    return NextResponse.json({ message: 'Class deleted successfully' });
    
  } catch (error) {
    console.error('Delete class error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
