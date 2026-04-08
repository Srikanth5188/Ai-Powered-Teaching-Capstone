import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import User from '@/lib/db/models/User';
import { getAuthUser } from '@/lib/jwt';

// GET all users (admin only)
export async function GET(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser || authUser.user_type !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized. Admin access required.' },
        { status: 403 }
      );
    }
    
    await dbConnect();
    
    const users = await User.find({})
      .select('-password')
      .sort({ created_at: -1 });
    
    return NextResponse.json({ users });
    
  } catch (error) {
    console.error('Get users error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST create a new user (admin only)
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
    const { name, email, password, user_type, phone, subject_ids } = body;
    
    if (!name || !email || !password || !user_type) {
      return NextResponse.json(
        { error: 'Name, email, password, and user type are required' },
        { status: 400 }
      );
    }
    
    // Check if email already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    
    if (existingUser) {
      return NextResponse.json(
        { error: 'An account with this email already exists' },
        { status: 400 }
      );
    }
    
    const { grade_level, teaching_grades } = body;
    
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      user_type,
      phone: phone || '',
      subject_ids: subject_ids || [],
      grade_level: user_type === 'student' ? grade_level : undefined,
      teaching_grades: user_type === 'teacher' ? (teaching_grades || []) : [],
    });
    
    const userData = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      user_type: user.user_type,
      phone: user.phone,
      subject_ids: user.subject_ids,
      grade_level: user.grade_level,
      teaching_grades: user.teaching_grades,
      created_at: user.created_at,
    };
    
    return NextResponse.json({ user: userData }, { status: 201 });
    
  } catch (error: any) {
    console.error('Create user error:', error);
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e: any) => e.message);
      return NextResponse.json(
        { error: messages.join(', ') },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
