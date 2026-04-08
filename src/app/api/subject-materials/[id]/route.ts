import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import SubjectMaterial from '@/lib/db/models/SubjectMaterial';
import User from '@/lib/db/models/User';
import { getAuthUser } from '@/lib/jwt';

// GET single material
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
    
    const material = await SubjectMaterial.findById(id)
      .populate('subject_id', 'name')
      .populate('uploaded_by', 'name');
    
    if (!material) {
      return NextResponse.json(
        { error: 'Material not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({ material });
    
  } catch (error) {
    console.error('Get material error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE material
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
    
    if (!['admin', 'teacher'].includes(authUser.user_type)) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }
    
    await dbConnect();
    
    const material = await SubjectMaterial.findById(id);
    
    if (!material) {
      return NextResponse.json(
        { error: 'Material not found' },
        { status: 404 }
      );
    }
    
    // Teachers can only delete their own uploads for their subjects
    if (authUser.user_type === 'teacher') {
      const teacher = await User.findById(authUser._id);
      const isOwnUpload = material.uploaded_by.toString() === authUser._id.toString();
      const isAssignedSubject = teacher?.subject_ids.map(id => id.toString()).includes(material.subject_id.toString());
      
      if (!isOwnUpload || !isAssignedSubject) {
        return NextResponse.json(
          { error: 'You can only delete your own materials for your assigned subjects' },
          { status: 403 }
        );
      }
    }
    
    await SubjectMaterial.findByIdAndDelete(id);
    
    return NextResponse.json({ message: 'Material deleted successfully' });
    
  } catch (error) {
    console.error('Delete material error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
