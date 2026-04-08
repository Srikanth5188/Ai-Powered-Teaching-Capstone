import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import TestSubmission from '@/lib/db/models/TestSubmission';
import Test from '@/lib/db/models/Test';
import Class from '@/lib/db/models/Class';
import User from '@/lib/db/models/User';
import { getAuthUser } from '@/lib/jwt';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY || '');

// POST - Generate AI report for class/all classes
export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    if (authUser.user_type !== 'teacher' && authUser.user_type !== 'admin') {
      return NextResponse.json(
        { error: 'Teacher or admin access required' },
        { status: 403 }
      );
    }
    
    const body = await request.json();
    const { class_id, format = 'pdf' } = body;
    
    await dbConnect();
    
    // Build query based on role and class selection
    let classQuery: any = {};
    let testQuery: any = {};
    
    if (authUser.user_type === 'teacher') {
      testQuery.teacher_id = authUser._id;
    }
    
    if (class_id && class_id !== 'all') {
      classQuery._id = class_id;
      testQuery.class_id = class_id;
    }
    
    // Fetch classes
    const classes = await Class.find(classQuery).populate('students', 'name email');
    
    // Fetch tests
    const tests = await Test.find(testQuery);
    const testIds = tests.map(t => t._id);
    
    // Fetch all submissions for these tests
    const submissions = await TestSubmission.find({ test_id: { $in: testIds } })
      .populate('test_id', 'title total_marks questions class_id')
      .populate('student_id', 'name email')
      .populate('class_id', 'class_name');
    
    // Organize data by class
    const classReports: any[] = [];
    
    for (const cls of classes) {
      const classSubmissions = submissions.filter(s => 
        (s.class_id as any)?._id?.toString() === cls._id.toString()
      );
      
      if (classSubmissions.length === 0) continue;
      
      const classTests = tests.filter(t => t.class_id.toString() === cls._id.toString());
      
      // Calculate class-level stats
      const totalStudents = cls.students.length;
      const participatingStudents = new Set(classSubmissions.map(s => (s.student_id as any)?._id?.toString())).size;
      const averageScore = classSubmissions.length > 0
        ? Math.round(classSubmissions.reduce((sum, s) => sum + s.percentage, 0) / classSubmissions.length)
        : 0;
      
      // Student performance breakdown
      const studentPerformance = (cls.students as any[]).map(student => {
        const studentSubs = classSubmissions.filter(s => 
          (s.student_id as any)?._id?.toString() === student._id.toString()
        );
        
        return {
          name: student.name,
          email: student.email,
          testsAttempted: studentSubs.length,
          averageScore: studentSubs.length > 0
            ? Math.round(studentSubs.reduce((sum, s) => sum + s.percentage, 0) / studentSubs.length)
            : 0,
          status: studentSubs.length === 0 ? 'No attempts' 
            : studentSubs.some(s => s.percentage >= 80) ? 'Excellent'
            : studentSubs.some(s => s.percentage >= 60) ? 'Good'
            : studentSubs.some(s => s.percentage >= 40) ? 'Needs Improvement'
            : 'At Risk'
        };
      });
      
      // Performance distribution
      const distribution = {
        excellent: studentPerformance.filter(s => s.status === 'Excellent').length,
        good: studentPerformance.filter(s => s.status === 'Good').length,
        needsImprovement: studentPerformance.filter(s => s.status === 'Needs Improvement').length,
        atRisk: studentPerformance.filter(s => s.status === 'At Risk').length,
        noAttempts: studentPerformance.filter(s => s.status === 'No attempts').length
      };
      
      classReports.push({
        className: cls.class_name,
        totalStudents,
        participatingStudents,
        participationRate: Math.round((participatingStudents / totalStudents) * 100),
        totalTests: classTests.length,
        averageScore,
        distribution,
        students: studentPerformance,
        tests: classTests.map(t => ({
          title: t.title,
          totalMarks: t.total_marks,
          submissionCount: classSubmissions.filter(s => (s.test_id as any)?._id?.toString() === t._id.toString()).length
        }))
      });
    }
    
    // Generate AI insights
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    
    const prompt = `You are an educational analyst. Analyze the following class performance data and provide detailed, actionable insights.

DATA:
${JSON.stringify(classReports, null, 2)}

Generate a comprehensive report with the following sections:

1. EXECUTIVE SUMMARY
   - Overall performance overview across all classes
   - Key highlights and concerns

2. CLASS-BY-CLASS ANALYSIS
   For each class:
   - Performance summary
   - Participation rate analysis
   - Top performers
   - Students needing attention
   - Specific recommendations

3. TREND ANALYSIS
   - Performance patterns
   - Areas of strength
   - Areas requiring intervention

4. RECOMMENDATIONS
   - For teachers: Specific teaching strategies
   - For struggling students: Intervention suggestions
   - For top performers: Extension activities

5. ACTION ITEMS
   - Immediate actions required
   - Short-term goals
   - Long-term improvements

Format the response as structured text with clear headings and bullet points. Be specific with student names where relevant. Keep the tone professional and constructive.`;

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        maxOutputTokens: 4096,
        temperature: 0.7,
      },
    });
    
    const aiInsights = result.response.text();
    
    return NextResponse.json({
      success: true,
      report: {
        generatedAt: new Date().toISOString(),
        generatedBy: authUser.name,
        classes: classReports,
        aiInsights,
        format
      }
    });
    
  } catch (error) {
    console.error('Generate report error:', error);
    return NextResponse.json(
      { error: 'Failed to generate report' },
      { status: 500 }
    );
  }
}
