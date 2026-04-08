import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import JoinRequest from '@/lib/db/models/JoinRequest';
import Class from '@/lib/db/models/Class';
import { getAuthUser } from '@/lib/jwt';

// PUT handle join request (accept/reject - teacher only)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const authUser = await getAuthUser(request);
    
    if (!authUser || authUser.user_type !== 'teacher') {
      return NextResponse.json(
        { error: 'Unauthorized. Teacher access required.' },
        { status: 403 }
      );
    }
    
    await dbConnect();
    
    const body = await request.json();
    const { action } = body; // 'accept' or 'reject'
    
    if (!action || !['accept', 'reject'].includes(action)) {
      return NextResponse.json(
        { error: 'Action must be "accept" or "reject"' },
        { status: 400 }
      );
    }
    
    const joinRequest = await JoinRequest.findById(id);
    
    if (!joinRequest) {
      return NextResponse.json(
        { error: 'Join request not found' },
        { status: 404 }
      );
    }
    
    // Verify the teacher owns this request
    if (joinRequest.teacher_id.toString() !== authUser._id.toString()) {
      return NextResponse.json(
        { error: 'Unauthorized. This request is not for your class.' },
        { status: 403 }
      );
    }
    
    if (joinRequest.status !== 'pending') {
      return NextResponse.json(
        { error: 'This request has already been processed' },
        { status: 400 }
      );
    }
    
    if (action === 'accept') {
      // Add student to class
      await Class.findByIdAndUpdate(
        joinRequest.class_id,
        { $addToSet: { students: joinRequest.student_id } }
      );
      joinRequest.status = 'accepted';
    } else {
      joinRequest.status = 'rejected';
    }
    
    await joinRequest.save();
    
    return NextResponse.json({
      message: `Request ${action}ed successfully`,
      request: joinRequest,
    });
    
  } catch (error) {
    console.error('Handle join request error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE join request (student can cancel pending, teacher can delete any)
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
    
    const joinRequest = await JoinRequest.findById(id);
    
    if (!joinRequest) {
      return NextResponse.json(
        { error: 'Join request not found' },
        { status: 404 }
      );
    }
    
    // Check permissions
    const isStudent = joinRequest.student_id.toString() === authUser._id.toString();
    const isTeacher = joinRequest.teacher_id.toString() === authUser._id.toString();
    const isAdmin = authUser.user_type === 'admin';
    
    if (!isStudent && !isTeacher && !isAdmin) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }
    
    // Students can only cancel pending requests
    if (isStudent && joinRequest.status !== 'pending') {
      return NextResponse.json(
        { error: 'You can only cancel pending requests' },
        { status: 400 }
      );
    }
    
    await JoinRequest.findByIdAndDelete(id);
    
    return NextResponse.json({ message: 'Request deleted successfully' });
    
  } catch (error) {
    console.error('Delete join request error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
