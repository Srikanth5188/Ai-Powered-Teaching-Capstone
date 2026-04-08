import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import User from '@/lib/db/models/User';
import { generateToken, setAuthCookie } from '@/lib/jwt';

export async function POST(request: NextRequest) {
  try {
    await dbConnect();
    
    const body = await request.json();
    const { name, email, password, user_type, phone, subject_ids, grade_level, teaching_grades } = body;
    
    // Validation
    if (!name || !email || !password || !user_type) {
      return NextResponse.json(
        { error: 'Name, email, password, and user type are required' },
        { status: 400 }
      );
    }
    
    // Check if user_type is valid (only student or teacher can signup)
    if (!['student', 'teacher'].includes(user_type)) {
      return NextResponse.json(
        { error: 'Invalid user type. Must be student or teacher' },
        { status: 400 }
      );
    }

    // Students must select a grade level
    if (user_type === 'student' && !grade_level) {
      return NextResponse.json(
        { error: 'Students must select a grade level' },
        { status: 400 }
      );
    }

    // Teachers must select at least one subject
    if (user_type === 'teacher' && (!subject_ids || subject_ids.length === 0)) {
      return NextResponse.json(
        { error: 'Teachers must select at least one subject' },
        { status: 400 }
      );
    }

    // Teachers must select at least one teaching grade
    if (user_type === 'teacher' && (!teaching_grades || teaching_grades.length === 0)) {
      return NextResponse.json(
        { error: 'Teachers must select at least one grade level to teach' },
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
    
    // Create new user
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      user_type,
      phone: phone || '',
      subject_ids: user_type === 'teacher' ? subject_ids : [],
      grade_level: user_type === 'student' ? grade_level : undefined,
      teaching_grades: user_type === 'teacher' ? teaching_grades : [],
      avatar: '',
    });
    
    // Generate token
    const token = generateToken(user);
    
    // Set cookie
    await setAuthCookie(token);
    
    // Return user data (without password)
    const userData = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      user_type: user.user_type,
      avatar: user.avatar,
      grade_level: user.grade_level,
      teaching_grades: user.teaching_grades,
    };
    
    return NextResponse.json({
      message: 'Signup successful',
      user: userData,
      token,
    }, { status: 201 });
    
  } catch (error: any) {
    console.error('Signup error:', error);
    
    // Handle mongoose validation errors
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
