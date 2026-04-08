import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import Class from '@/lib/db/models/Class';
import User from '@/lib/db/models/User';
import JoinRequest from '@/lib/db/models/JoinRequest';
import { getAuthUser } from '@/lib/jwt';
import mongoose from 'mongoose';

// GET all available classes for students to browse
export async function GET(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser || authUser.user_type !== 'student') {
      return NextResponse.json(
        { error: 'Unauthorized. Student access required.' },
        { status: 403 }
      );
    }
    
    await dbConnect();
    
    // Get full user details including grade_level using native driver to avoid caching
    const db = mongoose.connection.db!;
    const studentDoc = await db.collection('users').findOne({ 
      _id: new mongoose.Types.ObjectId(authUser._id.toString()) 
    });
    
    if (!studentDoc) {
      return NextResponse.json(
        { error: 'Student not found' },
        { status: 404 }
      );
    }

    // Get all pending join requests for this student to exclude those classes
    const pendingRequests = await JoinRequest.find({
      student_id: authUser._id,
      status: 'pending'
    }).select('class_id');
    const pendingClassIds = pendingRequests.map(r => r.class_id);
    
    // Build query: classes student is NOT enrolled in and hasn't requested
    const query: any = {
      students: { $ne: authUser._id },
      _id: { $nin: pendingClassIds }
    };
    
    // If student has a grade level, only show classes for that grade
    if (studentDoc.grade_level) {
      query.grade_level = studentDoc.grade_level;
    }
    
    const classes = await Class.find(query)
      .populate('subject_id', 'name description')
      .populate('teacher_id', 'name email teaching_grades')
      .sort({ created_at: -1 });
    
    return NextResponse.json({ classes });
    
  } catch (error) {
    console.error('Get available classes error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
