import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db/mongoose';
import User from '@/lib/db/models/User';
import { verifyToken, getTokenFromRequest } from '@/lib/jwt';

// Helper function to convert data to CSV
function toCSV(data: any[], fields: string[]): string {
  const header = fields.join(',');
  const rows = data.map(item => 
    fields.map(field => {
      let value = item[field];
      if (value === null || value === undefined) return '';
      if (typeof value === 'object') value = JSON.stringify(value);
      // Escape quotes and wrap in quotes if contains comma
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
    const format = url.searchParams.get('format') || 'csv';

    const users = await User.find().select('-password');
    
    if (format === 'json') {
      return NextResponse.json({ users });
    }

    // CSV format
    const fields = ['_id', 'name', 'email', 'user_type', 'phone', 'school_name', 'is_active', 'created_at'];
    const csv = toCSV(users.map(u => u.toObject()), fields);
    
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename=users.csv',
      },
    });
  } catch (error) {
    console.error('Export users error:', error);
    return NextResponse.json(
      { error: 'Failed to export users' },
      { status: 500 }
    );
  }
}
