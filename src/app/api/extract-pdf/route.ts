import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/jwt';
import { extractText } from 'unpdf';

export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }
    
    if (file.type !== 'application/pdf') {
      return NextResponse.json(
        { error: 'File must be a PDF' },
        { status: 400 }
      );
    }
    
    // Convert file to array buffer
    const bytes = await file.arrayBuffer();
    
    let extractedText = '';
    
    try {
      // Use unpdf to extract text - designed for serverless
      const result = await extractText(new Uint8Array(bytes), { mergePages: true });
      extractedText = result.text || '';
      
      console.log('PDF text extracted, length:', extractedText.length);
    } catch (pdfError) {
      console.error('unpdf error:', pdfError);
      return NextResponse.json(
        { error: 'Failed to parse PDF. The file may be corrupted or password-protected.' },
        { status: 400 }
      );
    }
    
    // Clean up the extracted text
    extractedText = extractedText
      .replace(/\r\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/\s{3,}/g, '  ')
      .trim();
    
    if (!extractedText || extractedText.trim().length < 50) {
      return NextResponse.json(
        { error: 'Could not extract meaningful text from PDF. Please try a different file or use the topic search.' },
        { status: 400 }
      );
    }
    
    // Limit to ~15000 chars for API
    if (extractedText.length > 15000) {
      extractedText = extractedText.slice(0, 15000);
    }
    
    const wordCount = extractedText.split(/\s+/).filter(w => w.length > 0).length;
    
    console.log(`Extracted ${wordCount} words from PDF`);
    
    return NextResponse.json({ 
      text: extractedText,
      wordCount
    });
    
  } catch (error) {
    console.error('PDF extraction error:', error);
    return NextResponse.json(
      { error: 'Failed to extract text from PDF. Please try a different file.' },
      { status: 500 }
    );
  }
}
