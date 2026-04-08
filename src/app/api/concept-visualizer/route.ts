import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import Content from '@/lib/db/models/Content';
import Class from '@/lib/db/models/Class';
import Subject from '@/lib/db/models/Subject';
import SubjectMaterial from '@/lib/db/models/SubjectMaterial';
import { getAuthUser } from '@/lib/jwt';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY || 'AIzaSyDquLdvijr2cpz0CtGcQolbLrurMB3mRBA');

export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    const body = await request.json();
    const { text, topic, useRag } = body;
    
    if (!text && !topic) {
      return NextResponse.json(
        { error: 'Either text or topic is required' },
        { status: 400 }
      );
    }
    
    let contentToAnalyze = text || '';
    let ragSource: string | null = null;
    
    // If using RAG (topic search without text), search curriculum files first
    if (useRag && topic && !text) {
      await dbConnect();
      
      // Ensure Subject model is registered before using SubjectMaterial with populate
      // This is needed because SubjectMaterial references Subject
      void Subject;
      
      // Get classes the user has access to
      let classIds: string[] = [];
      
      if (authUser.user_type === 'student') {
        const enrolledClasses = await Class.find({ students: authUser._id }).select('_id');
        classIds = enrolledClasses.map(c => c._id.toString());
      } else if (authUser.user_type === 'teacher') {
        const teacherClasses = await Class.find({ teacher_id: authUser._id }).select('_id');
        classIds = teacherClasses.map(c => c._id.toString());
      }
      
      // Search for relevant content in the Content model
      const searchRegex = new RegExp(topic.split(' ').join('|'), 'i');
      
      let relevantContent: any[] = [];
      let relevantMaterials: any[] = [];
      
      try {
        relevantContent = await Content.find({
          $and: [
            classIds.length > 0 ? { class_id: { $in: classIds } } : {},
            {
              $or: [
                { title: searchRegex },
                { content: searchRegex }
              ]
            }
          ]
        })
          .sort({ created_at: -1 })
          .limit(5);
      } catch (err) {
        console.log('Content search skipped:', err);
      }
      
      try {
        // Also search in SubjectMaterial (PDF uploads)
        relevantMaterials = await SubjectMaterial.find({
          $or: [
            { title: searchRegex },
            { extracted_text: searchRegex }
          ]
        })
          .populate('subject_id', 'name')
          .sort({ created_at: -1 })
          .limit(5);
      } catch (err) {
        console.log('SubjectMaterial search skipped:', err);
      }
      
      const foundContentCount = relevantContent.length + relevantMaterials.length;
      
      if (foundContentCount > 0) {
        // Combine relevant content from Content model
        const contentPieces: string[] = [];
        
        relevantContent.forEach(c => {
          contentPieces.push(`${c.title}:\n${c.content}`);
        });
        
        // Add relevant content from SubjectMaterial
        relevantMaterials.forEach(m => {
          const subjectName = (m.subject_id as any)?.name || 'Unknown Subject';
          // Limit extracted text to avoid token overflow
          const excerpt = m.extracted_text.slice(0, 1500);
          contentPieces.push(`${m.title} (${subjectName}):\n${excerpt}`);
        });
        
        contentToAnalyze = contentPieces.join('\n\n---\n\n');
        
        // Limit total content to prevent AI from being overwhelmed
        if (contentToAnalyze.length > 4000) {
          contentToAnalyze = contentToAnalyze.slice(0, 4000) + '...';
        }
        
        ragSource = `Curriculum (${relevantContent.length} notes, ${relevantMaterials.length} materials)`;
        
        // If content is too short, supplement with the topic
        if (contentToAnalyze.length < 500) {
          contentToAnalyze += `\n\nAdditional context about the topic "${topic}"`;
        }
      } else {
        // No curriculum content found, use Gemini's knowledge
        contentToAnalyze = `Explain the topic comprehensively: ${topic}`;
        ragSource = 'AI Knowledge';
      }
    } else if (!text && topic) {
      contentToAnalyze = `Explain the topic comprehensively: ${topic}`;
    }
    
    const prompt = `You are an expert educator who creates visual concept maps for students.

Analyze the following text/topic and extract the core concepts and their relationships.

TEXT/TOPIC TO ANALYZE:
${contentToAnalyze}

INSTRUCTIONS:
1. Extract exactly 6-8 core concepts from the text (not more!)
2. Identify hierarchical or causal relationships between concepts
3. Return ONLY a valid, complete JSON object - no truncation
4. Keep descriptions very brief (under 15 words each)

REQUIRED JSON FORMAT:
{
  "title": "Main topic title",
  "nodes": [
    {
      "id": "1",
      "label": "Concept Name",
      "description": "Brief description",
      "level": 0,
      "color": "#color"
    }
  ],
  "edges": [
    {
      "from": "1",
      "to": "2",
      "label": "relationship type",
      "arrows": "to"
    }
  ]
}

RULES FOR NODES:
- level 0 = main/central concept (usually 1)
- level 1 = primary concepts directly related to main
- level 2 = secondary concepts
- level 3 = supporting details
- Use these colors based on level:
  - level 0: "#ef4444" (red - main)
  - level 1: "#f97316" (orange - primary)
  - level 2: "#3b82f6" (blue - secondary)
  - level 3: "#22c55e" (green - details)

RULES FOR EDGES:
- Use relationship labels like: "includes", "causes", "leads to", "is part of", "requires", "produces", "affects", "consists of"
- Always include "arrows": "to" for direction

Return ONLY the JSON object, no additional text or markdown.`;

    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        maxOutputTokens: 8192,
        temperature: 0.2,
      },
    });
    
    const response = result.response;
    let jsonText = response.text();
    
    // Clean up the response - remove markdown code blocks if present
    jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
    // Try to repair incomplete JSON
    function repairJson(text: string): string {
      let repaired = text.trim();
      
      // Count open and close braces/brackets
      const openBraces = (repaired.match(/{/g) || []).length;
      const closeBraces = (repaired.match(/}/g) || []).length;
      const openBrackets = (repaired.match(/\[/g) || []).length;
      const closeBrackets = (repaired.match(/\]/g) || []).length;
      
      // If JSON is truncated, try to close it properly
      if (openBraces > closeBraces || openBrackets > closeBrackets) {
        // Remove any trailing incomplete property
        repaired = repaired.replace(/,\s*"[^"]*":\s*("[^"]*)?$/s, '');
        repaired = repaired.replace(/,\s*{\s*"[^"]*":\s*("[^"]*)?$/s, '');
        repaired = repaired.replace(/,\s*$/s, '');
        
        // Add missing closing brackets and braces
        const missingBrackets = openBrackets - (repaired.match(/\]/g) || []).length;
        const missingBraces = openBraces - (repaired.match(/}/g) || []).length;
        
        repaired += ']'.repeat(missingBrackets);
        repaired += '}'.repeat(missingBraces);
      }
      
      return repaired;
    }
    
    try {
      let conceptMap;
      try {
        conceptMap = JSON.parse(jsonText);
      } catch (e) {
        // Try to repair and parse again
        const repairedJson = repairJson(jsonText);
        conceptMap = JSON.parse(repairedJson);
      }
      
      // Validate the structure
      if (!conceptMap.nodes || !Array.isArray(conceptMap.nodes)) {
        throw new Error('Invalid concept map structure');
      }
      
      // Ensure we have at least some nodes
      if (conceptMap.nodes.length === 0) {
        conceptMap.nodes = [
          { id: '1', label: topic || 'Main Concept', description: 'Central topic', level: 0, color: '#ef4444' }
        ];
      }
      
      return NextResponse.json({ 
        conceptMap,
        ragSource
      });
    } catch (parseError) {
      console.error('Failed to parse concept map JSON:', parseError);
      console.error('Raw response (first 500 chars):', jsonText.slice(0, 500));
      
      // Try to extract any valid nodes from the partial JSON
      const nodeMatches = jsonText.match(/"label"\s*:\s*"([^"]+)"/g);
      const extractedLabels = nodeMatches 
        ? nodeMatches.map(m => m.match(/"label"\s*:\s*"([^"]+)"/)?.[1]).filter(Boolean)
        : [];
      
      // Build a fallback concept map with extracted labels
      const fallbackNodes = extractedLabels.length > 0
        ? extractedLabels.slice(0, 8).map((label, i) => ({
            id: String(i + 1),
            label: label as string,
            description: '',
            level: i === 0 ? 0 : i <= 2 ? 1 : 2,
            color: i === 0 ? '#ef4444' : i <= 2 ? '#f97316' : '#3b82f6'
          }))
        : [{ id: '1', label: topic || 'Main Concept', description: 'Central topic', level: 0, color: '#ef4444' }];
      
      // Create edges connecting nodes
      const fallbackEdges = fallbackNodes.length > 1
        ? fallbackNodes.slice(1).map((node, i) => ({
            from: '1',
            to: node.id,
            label: 'relates to',
            arrows: 'to'
          }))
        : [];
      
      return NextResponse.json({
        conceptMap: {
          title: topic || 'Concept Map',
          nodes: fallbackNodes,
          edges: fallbackEdges
        },
        ragSource,
        warning: 'Showing partial concept map from available data.'
      });
    }
    
  } catch (error) {
    console.error('Concept visualizer error:', error);
    return NextResponse.json(
      { error: 'Failed to generate concept map. Please try again.' },
      { status: 500 }
    );
  }
}
