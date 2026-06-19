import { NextRequest, NextResponse } from 'next/server';
import { detectIntent, generateLesson } from '@/lib/ai';
import { connectToDatabase } from '@/lib/db';
import Lesson from '@/models/Lesson';

export async function POST(request: NextRequest) {
  try {
    let body;
    try {
      body = await request.json();
    } catch (e) {
      console.error('[Generate API] JSON parse error:', e);
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_JSON',
            message: 'Request body is not valid JSON',
          },
        },
        { status: 400 }
      );
    }

    const { transcript, sessionId } = body;

    if (!transcript || typeof transcript !== 'string' || transcript.trim().length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'EMPTY_TRANSCRIPT',
            message: 'Transcript is empty',
            suggestion: 'Please speak a command like "Explain Photosynthesis for Class 6"',
          },
        },
        { status: 400 }
      );
    }

    const cleanTranscript = transcript.trim();
    console.log(`[Generate API] Processing transcript: "${cleanTranscript}"`);

    // Step 1: Detect intent to extract topic and parameters
    let parsedIntent;
    try {
      parsedIntent = await detectIntent(cleanTranscript);
      console.log(`[Generate API] Detected intent: ${parsedIntent.intent}`);
    } catch (error) {
      console.error('[Generate API] Intent detection error:', error);
      parsedIntent = {
        intent: 'EXPLAIN' as const,
        entities: {
          topic: cleanTranscript,
          grade: 6,
          count: 5,
          difficulty: 'easy' as const,
          subject: 'Science',
        },
        confidence: 0.5,
      };
    }

    if (parsedIntent.intent !== 'EXPLAIN') {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'WRONG_INTENT',
            message: `Detected intent: ${parsedIntent.intent}, expected EXPLAIN`,
            suggestion: 'This endpoint is for lesson generation. Use /api/quiz for quizzes.',
          },
          parsedIntent,
        },
        { status: 422 }
      );
    }

    const topic = parsedIntent.entities.topic || cleanTranscript;
    const grade = parsedIntent.entities.grade || 6;
    const subject = parsedIntent.entities.subject || 'Science';

    console.log(`[Generate API] Generating lesson: topic="${topic}", grade=${grade}, subject="${subject}"`);

    // Step 2: Generate lesson
    const startTime = Date.now();
    let content;
    try {
      console.log(`[Generate API] About to call generateLesson with: topic="${topic}", grade=${grade}, subject="${subject}"`);
      content = await generateLesson(topic, grade, subject);
      console.log(`[Generate API] Lesson generated successfully`);
    } catch (error) {
      console.error('[Generate API] Lesson generation error:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to generate lesson: ${errorMessage}`);
    }

    const processingTimeMs = Date.now() - startTime;

    let lessonId = `lesson_${Date.now()}`;
    try {
      const db = await connectToDatabase();
      if (db) {
        const savedLesson = await Lesson.create({
          sessionId,
          topic,
          grade,
          subject,
          content,
          language: 'hinglish',
        });
        lessonId = savedLesson._id.toString();
        console.log(`[Generate API] Lesson saved to DB with ID: ${lessonId}`);
      }
    } catch (dbError) {
      console.warn('[Generate API] Could not save lesson to DB:', dbError);
    }

    const lesson = {
      id: lessonId,
      topic,
      grade,
      subject,
      content,
      language: 'hinglish' as const,
      createdAt: new Date().toISOString(),
    };

    return NextResponse.json({
      success: true,
      data: {
        lesson,
        parsedIntent,
        processingTimeMs,
      },
    });
  } catch (error) {
    console.error('[Generate API] Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'GENERATION_ERROR',
          message: error instanceof Error ? error.message : 'An unexpected error occurred',
          suggestion: 'Please try again. If the problem persists, check your API key.',
        },
      },
      { status: 500 }
    );
  }
}
