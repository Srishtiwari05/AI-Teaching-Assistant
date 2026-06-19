import { NextRequest, NextResponse } from 'next/server';
import { detectIntent } from '@/lib/ai';
import { connectToDatabase } from '@/lib/db';
import Command from '@/models/Command';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { transcript, sessionId } = body;

    if (!transcript || typeof transcript !== 'string' || transcript.trim().length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'EMPTY_TRANSCRIPT',
            message: 'No transcript provided',
            suggestion: 'Please speak a command clearly',
          },
        },
        { status: 400 }
      );
    }

    const cleanTranscript = transcript.trim();
    console.log(`[Intent API] Processing transcript: "${cleanTranscript}"`);

    const startTime = Date.now();
    let parsedIntent;
    
    try {
      parsedIntent = await detectIntent(cleanTranscript);
    } catch (error) {
      console.error('[Intent API] Intent detection error:', error);
      // Return a default UNKNOWN intent on error
      parsedIntent = {
        intent: 'UNKNOWN' as const,
        entities: {
          topic: null,
          grade: 6,
          count: 5,
          difficulty: 'easy' as const,
          subject: 'Science',
        },
        confidence: 0,
      };
    }

    const processingTimeMs = Date.now() - startTime;

    console.log(`[Intent API] Detected intent: ${parsedIntent.intent} (confidence: ${parsedIntent.confidence}) in ${processingTimeMs}ms`);

    try {
      const db = await connectToDatabase();
      if (db) {
        await Command.create({
          sessionId,
          rawTranscript: cleanTranscript,
          intent: parsedIntent.intent,
          entities: parsedIntent.entities,
          processingTimeMs,
        });
      }
    } catch (dbError) {
      console.warn('[Intent API] Could not save command to DB:', dbError);
    }

    return NextResponse.json({
      success: true,
      data: {
        parsedIntent,
        processingTimeMs,
      },
    });
  } catch (error) {
    console.error('[Intent API] Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTENT_DETECTION_ERROR',
          message: error instanceof Error ? error.message : 'An unexpected error occurred',
          suggestion: 'Please try again. If the problem persists, check your API key.',
        },
      },
      { status: 500 }
    );
  }
}
