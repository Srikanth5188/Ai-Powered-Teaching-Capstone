import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db/mongoose';
import Subject from '@/lib/db/models/Subject';
import { verifyToken, getTokenFromRequest } from '@/lib/jwt';

function toCSV(data: any[], fields: string[]): string {
  const header = fields.join(',');
  const rows = data.map(item => 
    fields.map(field => {
      let value = item[field];
      if (value === null || value === undefined) return '';
      if (Array.isArray(value)) value = value.join(';');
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

    const subjects = await Subject.find();
    
    if (format === 'json') {
      return NextResponse.json({ subjects });
    }

    const fields = ['_id', 'name', 'description', 'grade_levels', 'created_at'];
    const csv = toCSV(subjects.map(s => s.toObject()), fields);
    
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename=subjects.csv',
      },
    });
  } catch (error) {
    console.error('Export subjects error:', error);
    return NextResponse.json({ error: 'Failed to export subjects' }, { status: 500 });
  }
}
