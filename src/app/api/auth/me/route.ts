import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/jwt';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }
    
    const userData = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      user_type: user.user_type,
      avatar: user.avatar,
      subject_ids: user.subject_ids?.map(id => id.toString()) || [],
      phone: user.phone,
      grade_level: user.grade_level,
      teaching_grades: user.teaching_grades || [],
      created_at: user.created_at,
    };
    
    return NextResponse.json({ user: userData });
    
  } catch (error) {
    console.error('Get current user error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
