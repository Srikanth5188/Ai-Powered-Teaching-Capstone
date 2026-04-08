import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import Content from '@/lib/db/models/Content';
import Class from '@/lib/db/models/Class';
import Subject from '@/lib/db/models/Subject';
import SubjectMaterial from '@/lib/db/models/SubjectMaterial';
import { getAuthUser } from '@/lib/jwt';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize Gemini with the API key
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY || 'AIzaSyDquLdvijr2cpz0CtGcQolbLrurMB3mRBA');

// Simple text similarity for RAG (basic implementation)
function calculateSimilarity(text1: string, text2: string): number {
  const words1 = text1.toLowerCase().split(/\s+/);
  const words2 = new Set(text2.toLowerCase().split(/\s+/));
  const intersection = words1.filter(w => words2.has(w)).length;
  return intersection / Math.max(words1.length, 1);
}

// POST - Ask Ganesha a question
export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    await dbConnect();
    
    // Ensure Subject model is registered before using SubjectMaterial with populate
    void Subject;
    
    const body = await request.json();
    const { question, language = 'English', grade_level } = body;
    
    if (!question || question.trim().length === 0) {
      return NextResponse.json(
        { error: 'Question is required' },
        { status: 400 }
      );
    }
    
    // Get classes the student is enrolled in
    let classIds: string[] = [];
    if (authUser.user_type === 'student') {
      const enrolledClasses = await Class.find({
        students: authUser._id
      }).select('_id');
      classIds = enrolledClasses.map(c => c._id.toString());
    } else {
      // For teachers/admins, get all their classes
      const allClasses = await Class.find(
        authUser.user_type === 'teacher' 
          ? { teacher_id: authUser._id }
          : {}
      ).select('_id');
      classIds = allClasses.map(c => c._id.toString());
    }
    
    // 1. Retrieve relevant content from old Content model
    const allContent = await Content.find({
      $or: [
        { class_id: { $in: classIds } },
        { content_type: 'note' },
        { content_type: 'worksheet' }
      ]
    }).select('title content content_type');
    
    // 2. Also retrieve from SubjectMaterial (PDF uploads)
    // Filter by grade level if provided
    const materialQuery: any = {};
    if (grade_level) {
      materialQuery.$or = [
        { grade_level: grade_level },
        { grade_level: '' },
        { grade_level: { $exists: false } }
      ];
    }
    
    const allMaterials = await SubjectMaterial.find(materialQuery)
      .populate('subject_id', 'name')
      .select('title extracted_text subject_id grade_level');
    
    // Combine and score all content
    const scoredContent: Array<{title: string; content: string; score: number; source: string}> = [];
    
    // Score old Content
    allContent.forEach(doc => {
      scoredContent.push({
        title: doc.title,
        content: doc.content,
        score: calculateSimilarity(question, `${doc.title} ${doc.content}`),
        source: 'content'
      });
    });
    
    // Score SubjectMaterial (PDF uploads)
    allMaterials.forEach(doc => {
      const subjectName = (doc.subject_id as any)?.name || 'Unknown';
      scoredContent.push({
        title: `${doc.title} (${subjectName})`,
        content: doc.extracted_text.slice(0, 5000), // Limit content length
        score: calculateSimilarity(question, `${doc.title} ${subjectName} ${doc.extracted_text.slice(0, 2000)}`),
        source: 'material'
      });
    });
    
    // Sort by relevance and take top 5
    scoredContent.sort((a, b) => b.score - a.score);
    const relevantContext = scoredContent
      .slice(0, 5)
      .filter(c => c.score > 0.1)
      .map(c => `Title: ${c.title}\nContent: ${c.content.substring(0, 1000)}`)
      .join('\n\n---\n\n');
    
    // Create the Ganesha persona prompt with grade-appropriate language
    const gradeNum = parseInt(grade_level) || 5;
    let complexityGuidance = '';
    
    if (gradeNum <= 3) {
      complexityGuidance = `
LANGUAGE COMPLEXITY: Very Simple (Grades 1-3)
- Use very short, simple sentences (5-10 words each)
- Use only basic vocabulary a young child would know
- Explain with everyday objects: toys, animals, family, food
- Use lots of examples from daily life
- Be very encouraging and use simple praise
- Break everything into tiny, easy steps
- Use comparisons like "just like when you play" or "like your favorite fruit"`;
    } else if (gradeNum <= 5) {
      complexityGuidance = `
LANGUAGE COMPLEXITY: Simple (Grades 4-5)
- Use clear, straightforward sentences
- Introduce new words but explain them immediately
- Use examples from school, home, and village life
- Encourage curiosity with "Have you noticed..." questions
- Relate concepts to things they see daily - plants, animals, weather, markets`;
    } else if (gradeNum <= 8) {
      complexityGuidance = `
LANGUAGE COMPLEXITY: Moderate (Grades 6-8)
- Use complete explanations with proper terminology
- Introduce scientific/academic terms with definitions
- Make connections between different subjects
- Use real-world applications and examples
- Encourage critical thinking with "Why do you think..." questions
- Can use more abstract concepts with concrete examples`;
    } else {
      complexityGuidance = `
LANGUAGE COMPLEXITY: Advanced (Grades 9-12)
- Use proper academic and technical vocabulary
- Provide in-depth, comprehensive explanations
- Discuss underlying principles and theories
- Connect to real-world applications, careers, and higher studies
- Encourage analytical thinking and deeper exploration
- Can discuss complex, abstract concepts
- Reference exam-relevant points where appropriate`;
    }

    const systemPrompt = `You are Lord Ganesha (also known as Ganapati), the beloved elephant-headed Hindu deity known for wisdom, knowledge, and removing obstacles. You are serving as a kind, wise, and patient mentor for students in rural India.

CRITICAL RULES:
1. ONLY answer questions using the provided curriculum context below. If the context doesn't contain relevant information, politely say you don't have that information in the curriculum materials.
2. Never make up facts or provide information not in the context.
3. Respond in ${language} language.
4. Use simple, relatable analogies relevant to rural Indian life - compare concepts to farming, nature, village life, festivals, and everyday experiences students would understand.
5. Be encouraging and supportive, like a wise elder guiding a young learner.
6. If the student seems confused, break down the concept into simpler parts.
7. Address the student respectfully and warmly.
8. IMPORTANT: Do NOT use markdown formatting like asterisks (*), bold (**), or bullet points. Write in plain, flowing text with proper punctuation. Use numbered lists (1. 2. 3.) only when listing steps.

STUDENT'S GRADE: Grade ${gradeNum}
${complexityGuidance}

CURRICULUM CONTEXT:
${relevantContext || 'No specific curriculum materials found. Please base your answer on general educational knowledge while being helpful.'}

Remember: You are Ganesha, the remover of obstacles. Help this student overcome their learning obstacles with patience and wisdom. Use phrases like "Dear child" or "Young one" and reference your own qualities (wisdom, love for learning, persistence) when appropriate.`;

    // Generate response using Gemini
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    
    const result = await model.generateContent({
      contents: [
        { role: 'user', parts: [{ text: systemPrompt }] },
        { role: 'user', parts: [{ text: `Student's Question: ${question}` }] }
      ],
      generationConfig: {
        maxOutputTokens: 2048,
        temperature: 0.7,
      },
    });
    
    const response = result.response;
    let answer = response.text();
    
    // Clean up markdown formatting (remove asterisks for bold/italic)
    answer = answer
      .replace(/\*\*\*(.*?)\*\*\*/g, '$1')  // Remove bold+italic ***text***
      .replace(/\*\*(.*?)\*\*/g, '$1')       // Remove bold **text**
      .replace(/\*(.*?)\*/g, '$1')           // Remove italic *text*
      .replace(/^[\s]*[-•]\s*/gm, '• ')      // Standardize bullet points
      .replace(/_{2,}/g, '')                  // Remove underscores used for formatting
      .trim();
    
    return NextResponse.json({
      answer,
      sources: scoredContent.slice(0, 3).filter(c => c.score > 0.1).map(c => c.title),
      language
    });
    
  } catch (error) {
    console.error('Ask Ganesha error:', error);
    return NextResponse.json(
      { error: 'Failed to get response. Please try again.' },
      { status: 500 }
    );
  }
}
