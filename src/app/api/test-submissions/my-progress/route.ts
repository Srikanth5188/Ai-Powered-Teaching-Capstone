import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import TestSubmission from '@/lib/db/models/TestSubmission';
import Test from '@/lib/db/models/Test';
import { getAuthUser } from '@/lib/jwt';

// GET student's own test progress
export async function GET(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    if (authUser.user_type !== 'student') {
      return NextResponse.json(
        { error: 'Student access required' },
        { status: 403 }
      );
    }
    
    await dbConnect();
    
    // Get all submissions by this student
    const submissions = await TestSubmission.find({ 
      student_id: authUser._id 
    })
      .populate({
        path: 'test_id',
        select: 'title total_marks deadline results_published subject_id',
        populate: {
          path: 'subject_id',
          select: 'name'
        }
      })
      .populate('class_id', 'class_name')
      .sort({ submitted_at: -1 });
    
    // Filter to only show results if results_published is true
    const filteredSubmissions = submissions.map(sub => {
      const test = sub.test_id as any;
      const submission = sub.toObject();
      
      // If results not published, hide marks and answers feedback
      if (!test?.results_published) {
        return {
          ...submission,
          total_marks_obtained: null,
          percentage: null,
          answers: submission.answers.map((a: any) => ({
            ...a,
            marks_obtained: null,
            feedback: null
          })),
          results_pending: true
        };
      }
      
      return {
        ...submission,
        results_pending: false
      };
    });
    
    // Calculate overall stats
    const publishedSubmissions = submissions.filter(s => (s.test_id as any)?.results_published);
    const stats = {
      totalTests: submissions.length,
      completedTests: submissions.filter(s => s.status === 'evaluated').length,
      averageScore: publishedSubmissions.length > 0
        ? Math.round(publishedSubmissions.reduce((sum, s) => sum + (s.percentage || 0), 0) / publishedSubmissions.length)
        : 0,
      pendingResults: submissions.filter(s => !(s.test_id as any)?.results_published).length
    };
    
    return NextResponse.json({ 
      submissions: filteredSubmissions,
      stats
    });
    
  } catch (error) {
    console.error('Get student progress error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
