import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/jwt';
import { GoogleGenerativeAI } from '@google/generative-ai';
import dbConnect from '@/lib/db/mongoose';
import Subject from '@/lib/db/models/Subject';
import SubjectMaterial from '@/lib/db/models/SubjectMaterial';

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
    const { 
      topic, 
      content_type = 'explanation', 
      language = 'English', 
      grade_level = '6-8',
      cultural_context = '',
      additional_instructions = '',
      subject_id = ''
    } = body;
    
    if (!topic) {
      return NextResponse.json(
        { error: 'Topic is required' },
        { status: 400 }
      );
    }
    
    // Fetch RAG context if subject is provided
    let ragContext = '';
    if (subject_id && subject_id !== 'general') {
      await dbConnect();
      
      // Ensure Subject model is registered
      void Subject;
      
      // Search in subject materials
      const materials = await SubjectMaterial.find({
        subject_id,
        extracted_text: { $regex: topic, $options: 'i' }
      }).limit(3);
      
      if (materials.length > 0) {
        ragContext = materials.map(m => {
          const text = m.extracted_text || '';
          const topicIndex = text.toLowerCase().indexOf(topic.toLowerCase());
          if (topicIndex >= 0) {
            const start = Math.max(0, topicIndex - 500);
            const end = Math.min(text.length, topicIndex + 1500);
            return text.substring(start, end);
          }
          return text.substring(0, 2000);
        }).join('\n\n---\n\n');
      }
    }
    
    const prompt = buildContentPrompt(topic, content_type, language, grade_level, cultural_context, additional_instructions, ragContext);
    
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        maxOutputTokens: 4096,
        temperature: 0.8,
      },
    });
    
    const response = result.response;
    let content = response.text();
    
    // Clean up any markdown if present
    content = content.replace(/\*\*/g, '').replace(/\*/g, '').trim();
    
    return NextResponse.json({ 
      content,
      used_curriculum: ragContext.length > 0
    });
    
  } catch (error) {
    console.error('Generate content error:', error);
    return NextResponse.json(
      { error: 'Failed to generate content' },
      { status: 500 }
    );
  }
}

function buildContentPrompt(
  topic: string, 
  contentType: string, 
  language: string, 
  gradeLevel: string,
  culturalContext: string,
  additionalInstructions: string,
  ragContext: string
): string {
  const gradeLevelGuide: Record<string, string> = {
    '1-3': 'Very simple language, short sentences, basic vocabulary. Use lots of examples from daily life. Maximum 200 words.',
    '4-5': 'Simple language, clear explanations. Use relatable examples. Maximum 300 words.',
    '6-8': 'Age-appropriate complexity, introduce new terms with explanations. Maximum 500 words.',
    '9-10': 'More detailed explanations, academic vocabulary. Maximum 700 words.',
    '11-12': 'Advanced explanations, prepare for higher studies. Maximum 1000 words.',
  };
  
  const contentTypeGuide: Record<string, string> = {
    lesson_plan: `Create a structured lesson plan with:
- Learning Objectives (2-3 points)
- Introduction (hook/motivation)
- Main Content (step-by-step teaching points)
- Activities (interactive exercises)
- Assessment (quick check questions)
- Conclusion (summary)`,
    
    explanation: `Provide a clear, engaging explanation of the topic. Include:
- Introduction to the concept
- Key points explained simply
- Real-world examples
- Connection to prior knowledge
- Summary`,
    
    story: `Create an educational story that teaches the concept. Include:
- Relatable characters (preferably from the cultural context)
- A narrative that naturally incorporates the learning
- Moral or learning takeaway
- Make it engaging and memorable`,
    
    quiz: `Create a quiz with:
- 5-8 questions
- Mix of question types (fill in blanks, true/false, short answer)
- Answers provided at the end
- Progressive difficulty`,
    
    summary: `Provide a concise summary with:
- Key points (bullet points)
- Important terms and definitions
- Quick revision notes
- Common misconceptions addressed`,
  };
  
  let prompt = `You are an expert Indian educator creating ${contentType.replace('_', ' ')} content about "${topic}".

TARGET AUDIENCE: ${gradeLevel} students
LANGUAGE: ${language}

CONTENT GUIDELINES:
${gradeLevelGuide[gradeLevel] || gradeLevelGuide['6-8']}

CONTENT TYPE REQUIREMENTS:
${contentTypeGuide[contentType] || contentTypeGuide.explanation}`;

  // Add RAG context if available
  if (ragContext) {
    prompt += `\n\nCURRICULUM REFERENCE MATERIAL:
The following is content from the official curriculum materials. Use this as the primary source for your content:
---
${ragContext}
---
IMPORTANT: Base your content primarily on the curriculum material above. Ensure accuracy and alignment with the official syllabus.`;
  }

  if (culturalContext) {
    prompt += `\n\nCULTURAL CONTEXT: Incorporate references to ${culturalContext}. Use examples, stories, or analogies from this cultural background to make the content more relatable.`;
  }
  
  if (additionalInstructions) {
    prompt += `\n\nADDITIONAL REQUIREMENTS: ${additionalInstructions}`;
  }
  
  prompt += `\n\nIMPORTANT:
- Write in ${language}
- Use age-appropriate language for ${gradeLevel} students
- Make content engaging and educational
- Include practical examples
- Avoid complex jargon unless explained
- Do NOT use markdown formatting (no ** or *)

Generate the content now:`;

  return prompt;
}
