import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db/mongoose';
import Progress from '@/lib/db/models/Progress';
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

    const progress = await Progress.find()
      .populate('student_id', 'name email')
      .populate('class_id', 'name');
    
    if (format === 'json') {
      return NextResponse.json({ progress });
    }

    const flatData = progress.map(p => ({
      _id: p._id.toString(),
      student_name: (p.student_id as any)?.name || '',
      student_email: (p.student_id as any)?.email || '',
      class_name: (p.class_id as any)?.name || '',
      game_id: p.game_id,
      game_name: p.game_name,
      score: p.score,
      max_score: p.max_score,
      completed_at: p.completed_at,
    }));

    const fields = ['_id', 'student_name', 'student_email', 'class_name', 'game_id', 'game_name', 'score', 'max_score', 'completed_at'];
    const csv = toCSV(flatData, fields);
    
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename=progress.csv',
      },
    });
  } catch (error) {
    console.error('Export progress error:', error);
    return NextResponse.json({ error: 'Failed to export progress' }, { status: 500 });
  }
}
