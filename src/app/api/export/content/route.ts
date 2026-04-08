import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db/mongoose';
import Content from '@/lib/db/models/Content';
import { verifyToken, getTokenFromRequest } from '@/lib/jwt';

function toCSV(data: any[], fields: string[]): string {
  const header = fields.join(',');
  const rows = data.map(item => 
    fields.map(field => {
      let value = item[field];
      if (value === null || value === undefined) return '';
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

    const content = await Content.find()
      .populate('teacher_id', 'name email')
      .populate('class_id', 'name');
    
    if (format === 'json') {
      return NextResponse.json({ content });
    }

    const flatData = content.map(c => ({
      _id: c._id.toString(),
      title: c.title,
      content_type: c.content_type,
      class_name: (c.class_id as any)?.name || '',
      teacher_name: (c.teacher_id as any)?.name || '',
      teacher_email: (c.teacher_id as any)?.email || '',
      created_at: c.created_at,
    }));

    const fields = ['_id', 'title', 'content_type', 'class_name', 'teacher_name', 'teacher_email', 'created_at'];
    const csv = toCSV(flatData, fields);
    
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename=content.csv',
      },
    });
  } catch (error) {
    console.error('Export content error:', error);
    return NextResponse.json({ error: 'Failed to export content' }, { status: 500 });
  }
}
