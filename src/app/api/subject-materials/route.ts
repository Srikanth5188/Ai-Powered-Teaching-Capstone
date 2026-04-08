import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import SubjectMaterial from '@/lib/db/models/SubjectMaterial';
import Subject from '@/lib/db/models/Subject';
import User from '@/lib/db/models/User';
import { getAuthUser } from '@/lib/jwt';
import { extractText } from 'unpdf';

// GET all subject materials (filtered by role)
export async function GET(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    await dbConnect();
    
    const { searchParams } = new URL(request.url);
    const subjectId = searchParams.get('subject_id');
    
    let query: any = {};
    
    // Filter by subject if provided
    if (subjectId) {
      query.subject_id = subjectId;
    }
    
    // Teachers can only see materials for their subjects
    if (authUser.user_type === 'teacher') {
      const teacher = await User.findById(authUser._id);
      if (teacher && teacher.subject_ids.length > 0) {
        query.subject_id = { $in: teacher.subject_ids };
      } else {
        return NextResponse.json({ materials: [] });
      }
    }
    
    const materials = await SubjectMaterial.find(query)
      .populate('subject_id', 'name')
      .populate('uploaded_by', 'name')
      .sort({ created_at: -1 });
    
    return NextResponse.json({ materials });
    
  } catch (error) {
    console.error('Get materials error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Upload new subject material with PDF
export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Only admin and teacher can upload
    if (!['admin', 'teacher'].includes(authUser.user_type)) {
      return NextResponse.json(
        { error: 'Only admins and teachers can upload materials' },
        { status: 403 }
      );
    }
    
    await dbConnect();
    
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const title = formData.get('title') as string;
    const description = formData.get('description') as string;
    const subjectId = formData.get('subject_id') as string;
    const gradeLevel = formData.get('grade_level') as string;
    
    if (!file || !title || !subjectId) {
      return NextResponse.json(
        { error: 'File, title, and subject are required' },
        { status: 400 }
      );
    }
    
    if (file.type !== 'application/pdf') {
      return NextResponse.json(
        { error: 'Only PDF files are allowed' },
        { status: 400 }
      );
    }
    
    // Verify subject exists
    const subject = await Subject.findById(subjectId);
    if (!subject) {
      return NextResponse.json(
        { error: 'Subject not found' },
        { status: 404 }
      );
    }
    
    // Teachers can only upload to their assigned subjects
    if (authUser.user_type === 'teacher') {
      const teacher = await User.findById(authUser._id);
      if (!teacher || !teacher.subject_ids.map(id => id.toString()).includes(subjectId)) {
        return NextResponse.json(
          { error: 'You can only upload materials for your assigned subjects' },
          { status: 403 }
        );
      }
    }
    
    // Extract text from PDF
    const bytes = await file.arrayBuffer();
    let extractedText = '';
    
    try {
      const result = await extractText(new Uint8Array(bytes), { mergePages: true });
      extractedText = result.text || '';
      
      // Clean up the text
      extractedText = extractedText
        .replace(/\r\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .replace(/\s{3,}/g, '  ')
        .trim();
        
    } catch (pdfError) {
      console.error('PDF extraction error:', pdfError);
      return NextResponse.json(
        { error: 'Failed to extract text from PDF. Please try a different file.' },
        { status: 400 }
      );
    }
    
    if (!extractedText || extractedText.length < 50) {
      return NextResponse.json(
        { error: 'Could not extract meaningful text from PDF. Please try a different file.' },
        { status: 400 }
      );
    }
    
    // Create the material record
    const material = await SubjectMaterial.create({
      subject_id: subjectId,
      title,
      description: description || '',
      file_name: file.name,
      file_type: file.type,
      file_size: file.size,
      extracted_text: extractedText,
      grade_level: gradeLevel || '',
      uploaded_by: authUser._id,
    });
    
    const populatedMaterial = await SubjectMaterial.findById(material._id)
      .populate('subject_id', 'name')
      .populate('uploaded_by', 'name');
    
    return NextResponse.json({ 
      material: populatedMaterial,
      message: 'Material uploaded successfully',
      wordCount: extractedText.split(/\s+/).length
    }, { status: 201 });
    
  } catch (error: any) {
    console.error('Upload material error:', error);
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e: any) => e.message);
      return NextResponse.json(
        { error: messages.join(', ') },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
