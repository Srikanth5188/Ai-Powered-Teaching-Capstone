import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db/mongoose';
import Log from '@/lib/db/models/Log';
import { verifyToken, getTokenFromRequest } from '@/lib/jwt';

// GET /api/logs - Get all logs (admin only)
export async function GET(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request);
    if (!token) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const decoded = verifyToken(token);
    if (!decoded || decoded.user_type !== 'admin') {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    await connectDB();
    
    const url = new URL(request.url);
    const limit = parseInt(url.searchParams.get('limit') || '100');
    const skip = parseInt(url.searchParams.get('skip') || '0');
    const action = url.searchParams.get('action');
    const level = url.searchParams.get('level');

    const query: any = {};
    if (action) query.action = action;
    if (level) query.level = level;

    const logs = await Log.find(query)
      .populate('user_id', 'name email')
      .sort({ timestamp: -1 })
      .limit(limit)
      .skip(skip);

    const total = await Log.countDocuments(query);

    return NextResponse.json({ 
      logs, 
      total,
      hasMore: skip + logs.length < total
    });
  } catch (error) {
    console.error('Get logs error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch logs' },
      { status: 500 }
    );
  }
}

// POST /api/logs - Create a new log entry
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    
    const body = await request.json();
    const { user_id, action, level, message } = body;

    const log = new Log({
      user_id,
      action,
      level: level || 'INFO',
      message,
    });

    await log.save();

    return NextResponse.json({ 
      message: 'Log created successfully',
      log 
    }, { status: 201 });
  } catch (error) {
    console.error('Create log error:', error);
    return NextResponse.json(
      { error: 'Failed to create log' },
      { status: 500 }
    );
  }
}
