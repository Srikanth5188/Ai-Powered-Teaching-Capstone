import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db/mongoose';
import Progress from '@/lib/db/models/Progress';
import { getAuthUser } from '@/lib/jwt';

// GET /api/progress - Get progress data
export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    await connectDB();
    
    const url = new URL(request.url);
    const studentId = url.searchParams.get('student_id');
    const classId = url.searchParams.get('class_id');

    let query: any = {};

    // Students can only view their own progress
    if (user.user_type === 'student') {
      query.student_id = user._id;
    } else if (studentId) {
      // Teachers/Admins can view any student's progress
      query.student_id = studentId;
    }

    if (classId) {
      query.class_id = classId;
    }

    const progress = await Progress.find(query)
      .populate('class_id', 'name')
      .sort({ completed_at: -1 });

    return NextResponse.json({ progress });
  } catch (error) {
    console.error('Get progress error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch progress' },
      { status: 500 }
    );
  }
}

// POST /api/progress - Save progress data
export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    await connectDB();
    
    const body = await request.json();
    const { class_id, game_id, game_name, score, max_score } = body;

    const progress = new Progress({
      student_id: user._id,
      class_id: class_id || null,
      game_id,
      game_name,
      score,
      max_score: max_score || 100,
    });

    await progress.save();

    return NextResponse.json({
      message: 'Progress saved successfully',
      progress,
    }, { status: 201 });
  } catch (error) {
    console.error('Save progress error:', error);
    return NextResponse.json(
      { error: 'Failed to save progress' },
      { status: 500 }
    );
  }
}
