import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db/mongoose';
import Class from '@/lib/db/models/Class';
import { verifyToken, getTokenFromRequest } from '@/lib/jwt';

function toCSV(data: any[], fields: string[]): string {
  const header = fields.join(',');
  const rows = data.map(item => 
    fields.map(field => {
      let value = item[field];
      if (value === null || value === undefined) return '';
      if (Array.isArray(value)) value = value.length;
      if (typeof value === 'object' && value._id) value = value._id;
      if (typeof value === 'object') value = JSON.stringify(value);
      value = String(value).replace(/"/g, '""');
      if (value.includes(',') || value.includes('"') || value.includes('\n')) {
        value = `"${value}"`;
      }
      return value;
    }).join(',')
  );
  return [header, ...rows].join('\n');
}

export async function GET(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request);
    if (!token) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const decoded = verifyToken(token);
    if (!decoded || decoded.user_type !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    await connectDB();
    
    const url = new URL(request.url);
    const format = url.searchParams.get('format') || 'csv';

    const classes = await Class.find()
      .populate('teacher_id', 'name email')
      .populate('subject_id', 'name')
      .populate('students', 'name email');
    
    if (format === 'json') {
      return NextResponse.json({ classes });
    }

    // For CSV, flatten the data
    const flatData = classes.map(c => ({
      _id: c._id.toString(),
      name: c.name,
      description: c.description,
      teacher_name: (c.teacher_id as any)?.name || '',
      teacher_email: (c.teacher_id as any)?.email || '',
      subject_name: (c.subject_id as any)?.name || '',
      grade_level: c.grade_level,
      section: c.section,
      student_count: c.students?.length || 0,
      is_active: c.is_active,
      created_at: c.created_at,
    }));

    const fields = ['_id', 'name', 'description', 'teacher_name', 'teacher_email', 'subject_name', 'grade_level', 'section', 'student_count', 'is_active', 'created_at'];
    const csv = toCSV(flatData, fields);
    
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename=classes.csv',
      },
    });
  } catch (error) {
    console.error('Export classes error:', error);
    return NextResponse.json({ error: 'Failed to export classes' }, { status: 500 });
  }
}
