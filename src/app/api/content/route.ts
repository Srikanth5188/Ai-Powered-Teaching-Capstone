import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import Content from '@/lib/db/models/Content';
import Class from '@/lib/db/models/Class';
import { getAuthUser } from '@/lib/jwt';

// GET content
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
    
    let query: any = {};
    
    if (authUser.user_type === 'teacher') {
      // Teachers see content they created
      query.teacher_id = authUser._id;
    } else if (authUser.user_type === 'student') {
      // Students see content from classes they're enrolled in
      const enrolledClasses = await Class.find({ students: authUser._id }).select('_id');
      query.class_id = { $in: enrolledClasses.map(c => c._id) };
    }
    // Admin sees all content
    
    if (classId) {
      query.class_id = classId;
    }
    
    const content = await Content.find(query)
      .populate('class_id', 'class_name')
      .populate('teacher_id', 'name')
      .sort({ created_at: -1 });
    
    return NextResponse.json({ content });
    
  } catch (error) {
    console.error('Get content error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST create content (teacher only)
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
    const { class_id, title, content, content_type } = body;
    
    if (!class_id || !title || !content) {
      return NextResponse.json(
        { error: 'Class ID, title, and content are required' },
        { status: 400 }
      );
    }
    
    // Verify class exists and belongs to teacher
    const classData = await Class.findById(class_id);
    if (!classData) {
      return NextResponse.json(
        { error: 'Class not found' },
        { status: 404 }
      );
    }
    
    if (classData.teacher_id.toString() !== authUser._id.toString()) {
      return NextResponse.json(
        { error: 'You can only add content to your own classes' },
        { status: 403 }
      );
    }
    
    const newContent = await Content.create({
      class_id,
      teacher_id: authUser._id,
      title,
      content,
      content_type: content_type || 'note',
    });
    
    const populatedContent = await Content.findById(newContent._id)
      .populate('class_id', 'class_name')
      .populate('teacher_id', 'name');
    
    return NextResponse.json({ content: populatedContent }, { status: 201 });
    
  } catch (error) {
    console.error('Create content error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
