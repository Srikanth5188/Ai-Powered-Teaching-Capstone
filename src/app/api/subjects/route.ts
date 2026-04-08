import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import Subject from '@/lib/db/models/Subject';
import { getAuthUser } from '@/lib/jwt';

// GET all subjects (public)
export async function GET() {
  try {
    await dbConnect();
    
    const subjects = await Subject.find({}).sort({ name: 1 });
    
    return NextResponse.json({ subjects });
    
  } catch (error) {
    console.error('Get subjects error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST create a new subject (admin only)
export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser || authUser.user_type !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized. Admin access required.' },
        { status: 403 }
      );
    }
    
    await dbConnect();
    
    const body = await request.json();
    const { name, description, grade_levels, image_url } = body;
    
    if (!name) {
      return NextResponse.json(
        { error: 'Subject name is required' },
        { status: 400 }
      );
    }
    
    const subject = await Subject.create({
      name,
      description: description || '',
      grade_levels: grade_levels || [],
      image_url: image_url || '',
    });
    
    return NextResponse.json({ subject }, { status: 201 });
    
  } catch (error: any) {
    console.error('Create subject error:', error);
    
    if (error.code === 11000) {
      return NextResponse.json(
        { error: 'A subject with this name already exists' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
