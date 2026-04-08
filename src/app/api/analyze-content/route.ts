import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/jwt';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY || 'AIzaSyDquLdvijr2cpz0CtGcQolbLrurMB3mRBA');

export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser || authUser.user_type !== 'teacher') {
      return NextResponse.json(
        { error: 'Unauthorized. Teacher access required.' },
        { status: 403 }
      );
    }
    
    const body = await request.json();
    const { text } = body;
    
    if (!text || text.trim().length < 100) {
      return NextResponse.json(
        { error: 'Text content is too short for analysis. Please provide more content.' },
        { status: 400 }
      );
    }
    
    const prompt = `You are an expert educational content analyst. Analyze the following educational content and provide insights.

CONTENT TO ANALYZE:
${text.slice(0, 10000)}

Analyze this content and return a JSON object with the following structure:
{
  "difficulty": "Easy" | "Medium" | "Hard" (based on vocabulary, concepts, and complexity),
  "topics": ["topic1", "topic2", "topic3"] (3-5 main topics/concepts covered),
  "keyPoints": ["point1", "point2", "point3", "point4", "point5"] (5 key learning points),
  "suggestions": [
    "Teaching suggestion 1",
    "Teaching suggestion 2", 
    "Teaching suggestion 3",
    "Teaching suggestion 4"
  ] (4 practical teaching suggestions for educators)
}

GUIDELINES:
- Difficulty should reflect the reading level and conceptual complexity
- Topics should be specific educational concepts, not generic terms
- Key points should capture the most important learning outcomes
- Suggestions should be actionable advice for teachers

Return ONLY the JSON object, no additional text or markdown.`;

    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        maxOutputTokens: 2048,
        temperature: 0.3,
      },
    });
    
    const response = result.response;
    let jsonText = response.text();
    
    // Clean up response
    jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
    try {
      const analysis = JSON.parse(jsonText);
      
      // Validate and ensure structure
      const validatedAnalysis = {
        difficulty: analysis.difficulty || 'Medium',
        topics: (analysis.topics || []).slice(0, 5),
        keyPoints: (analysis.keyPoints || []).slice(0, 5),
        suggestions: (analysis.suggestions || []).slice(0, 4),
      };
      
      return NextResponse.json({ analysis: validatedAnalysis });
    } catch (parseError) {
      console.error('Failed to parse analysis:', parseError);
      
      // Return default analysis
      return NextResponse.json({
        analysis: {
          difficulty: 'Medium',
          topics: ['General topic from content'],
          keyPoints: ['Content successfully extracted', 'Ready for manual review'],
          suggestions: ['Review the extracted content manually', 'Consider breaking down into smaller sections'],
        }
      });
    }
    
  } catch (error) {
    console.error('Analyze content error:', error);
    return NextResponse.json(
      { error: 'Failed to analyze content' },
      { status: 500 }
    );
  }
}
