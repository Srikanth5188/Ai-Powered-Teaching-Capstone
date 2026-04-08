import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db/mongoose';
import Log from '@/lib/db/models/Log';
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

    const logs = await Log.find()
      .populate('user_id', 'name email')
      .sort({ timestamp: -1 })
      .limit(1000); // Limit to last 1000 logs for export
    
    if (format === 'json') {
      return NextResponse.json({ logs });
    }

    const flatData = logs.map(l => ({
      _id: l._id.toString(),
      user_name: (l.user_id as any)?.name || 'System',
      user_email: (l.user_id as any)?.email || '',
      level: l.level,
      action: l.action || '',
      message: l.message,
      timestamp: l.timestamp,
    }));

    const fields = ['_id', 'user_name', 'user_email', 'level', 'action', 'message', 'timestamp'];
    const csv = toCSV(flatData, fields);
    
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename=logs.csv',
      },
    });
  } catch (error) {
    console.error('Export logs error:', error);
    return NextResponse.json({ error: 'Failed to export logs' }, { status: 500 });
  }
}
