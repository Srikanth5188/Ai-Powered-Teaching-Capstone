import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/jwt';
import { GoogleGenerativeAI } from '@google/generative-ai';
import dbConnect from '@/lib/db/mongoose';
import Subject from '@/lib/db/models/Subject';
import SubjectMaterial from '@/lib/db/models/SubjectMaterial';
import Content from '@/lib/db/models/Content';
import mongoose from 'mongoose';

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
    const { topic, num_questions = 5, question_type = 'mcq', difficulty = 'medium', subject_id, use_rag = false } = body;
    
    if (!topic) {
      return NextResponse.json(
        { error: 'Topic is required' },
        { status: 400 }
      );
    }
    
    // Fetch RAG context if subject is provided
    let ragContext = '';
    if (use_rag && subject_id) {
      await dbConnect();
      
      // Ensure Subject model is registered
      void Subject;
      
      // Convert subject_id to ObjectId for proper MongoDB matching
      let subjectObjectId;
      try {
        subjectObjectId = new mongoose.Types.ObjectId(subject_id);
      } catch (e) {
        console.error('Invalid subject_id format:', subject_id);
      }
      
      if (subjectObjectId) {
        // First try to find materials matching the topic
        let materials = await SubjectMaterial.find({
          subject_id: subjectObjectId,
          extracted_text: { $regex: topic, $options: 'i' }
        }).limit(3);
        
        // If no topic match, get ALL materials for this subject (important for RAG!)
        if (materials.length === 0) {
          console.log('No topic match, fetching all materials for subject:', subject_id);
          materials = await SubjectMaterial.find({
            subject_id: subjectObjectId
          }).limit(5);
        }
        
        console.log('Found materials:', materials.length, 'for subject:', subject_id);
        
        if (materials.length > 0) {
          ragContext = materials.map(m => {
            // Extract relevant portion (limit to 2000 chars per doc)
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
        
        // Also search in content
        let contents = await Content.find({
          subject_id: subjectObjectId,
          $or: [
            { title: { $regex: topic, $options: 'i' } },
            { content: { $regex: topic, $options: 'i' } }
          ]
        }).limit(3);
        
        // If no topic match in content, get all content for this subject
        if (contents.length === 0) {
          contents = await Content.find({
            subject_id: subjectObjectId
          }).limit(3);
        }
        
        if (contents.length > 0) {
          ragContext += '\n\n---\n\n' + contents.map(c => c.content?.substring(0, 2000) || '').join('\n\n');
        }
      }
    }
    
    console.log('RAG Context length:', ragContext.length, 'chars, use_rag:', use_rag, 'subject_id:', subject_id);
    
    const prompt = buildPrompt(topic, num_questions, question_type, difficulty, ragContext);
    
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        maxOutputTokens: 4096,
        temperature: 0.7,
      },
    });
    
    const response = result.response;
    let jsonText = response.text();
    
    // Clean up response
    jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
    try {
      const parsed = JSON.parse(jsonText);
      const questions = parsed.questions || parsed;
      
      // Validate and format questions
      const formattedQuestions = questions.map((q: any) => ({
        question: q.question,
        question_type: question_type,
        options: question_type === 'mcq' ? (q.options || []).slice(0, 4) : 
                 question_type === 'true_false' ? ['True', 'False'] : undefined,
        correct_answer: q.correct_answer || q.answer || '',
        marks: q.marks || 1,
      }));
      
      return NextResponse.json({ 
        questions: formattedQuestions,
        used_rag: ragContext.length > 0
      });
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError);
      return NextResponse.json(
        { error: 'Failed to parse generated questions. Please try again.' },
        { status: 500 }
      );
    }
    
  } catch (error) {
    console.error('Generate questions error:', error);
    return NextResponse.json(
      { error: 'Failed to generate questions' },
      { status: 500 }
    );
  }
}

function buildPrompt(topic: string, numQuestions: number, questionType: string, difficulty: string, ragContext: string): string {
  const difficultyGuide = {
    easy: 'simple, straightforward questions suitable for beginners',
    medium: 'moderate difficulty questions requiring some understanding',
    hard: 'challenging questions requiring deep understanding and analysis'
  };
  
  let typeInstructions = '';
  
  switch (questionType) {
    case 'mcq':
      typeInstructions = `
For each question, provide:
- "question": The question text
- "options": An array of exactly 4 options (strings)
- "correct_answer": The exact text of the correct option
- "marks": 1`;
      break;
    case 'true_false':
      typeInstructions = `
For each question, provide:
- "question": A statement that is either true or false
- "correct_answer": Either "True" or "False"
- "marks": 1`;
      break;
    case 'short_answer':
      typeInstructions = `
For each question, provide:
- "question": A question requiring a brief answer (1-2 sentences)
- "correct_answer": The expected answer (for teacher reference)
- "marks": 2`;
      break;
    case 'long_answer':
      typeInstructions = `
For each question, provide:
- "question": A question requiring a detailed explanation or essay-type answer
- "correct_answer": Key points that should be covered (for teacher reference)
- "marks": 5`;
      break;
  }

  let contextSection = '';
  if (ragContext) {
    contextSection = `
CURRICULUM CONTEXT (Use this to generate accurate, curriculum-aligned questions):
${ragContext.substring(0, 6000)}

---
`;
  }
  
  return `You are an expert educator creating ${difficulty} difficulty questions about "${topic}".

${contextSection}

Generate exactly ${numQuestions} ${questionType.replace('_', ' ')} questions.

Difficulty Level: ${difficultyGuide[difficulty as keyof typeof difficultyGuide]}

${typeInstructions}

IMPORTANT:
- ${ragContext ? 'Base questions on the provided curriculum context when possible' : 'Questions should be educational and factually accurate'}
- For MCQ, all 4 options should be plausible but only one correct
- Vary the questions to cover different aspects of the topic
- Make questions clear and unambiguous

Return ONLY a valid JSON object in this format:
{
  "questions": [
    {
      "question": "...",
      ${questionType === 'mcq' ? '"options": ["A", "B", "C", "D"],' : ''}
      "correct_answer": "...",
      "marks": ${questionType === 'long_answer' ? 5 : questionType === 'short_answer' ? 2 : 1}
    }
  ]
}

No markdown, no extra text, just the JSON.`;
}
