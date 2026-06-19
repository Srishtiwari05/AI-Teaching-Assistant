import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import Session from '@/models/Session';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { teacherId = 'demo_teacher', subject = 'Science', grade = 6, topic = '' } = body;

    let sessionId = `session_${Date.now()}`;
    try {
      const db = await connectToDatabase();
      if (db) {
        const savedSession = await Session.create({
          teacherId,
          subject,
          grade,
          topic,
          status: 'active',
        });
        sessionId = savedSession._id.toString();
        console.log(`[Session API] Session created with ID: ${sessionId}`);
      }
    } catch (dbError) {
      console.warn('[Session API] Could not save session to DB:', dbError);
      // Continue with ephemeral session ID
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          sessionId,
          status: 'active',
          startedAt: new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[Session API] Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'SESSION_ERROR',
          message: error instanceof Error ? error.message : 'Failed to create session',
        },
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { sessionId, action } = body;

    if (!sessionId || action !== 'end') {
      return NextResponse.json({ success: false, error: 'Invalid request' }, { status: 400 });
    }

    let duration = 0;
    try {
      const db = await connectToDatabase();
      if (db) {
        const session = await Session.findById(sessionId);
        if (session) {
          session.status = 'completed';
          session.endedAt = new Date();
          await session.save();
          duration = Math.floor((session.endedAt.getTime() - session.startedAt.getTime()) / 1000);
        }
      }
    } catch (dbError) {
      console.warn('Could not update session in DB:', dbError);
    }

    return NextResponse.json({
      success: true,
      data: {
        sessionId,
        status: 'completed',
        duration,
      },
    });
  } catch (error) {
    console.error('Session API error:', error);
    return NextResponse.json({ success: false, error: 'Failed to update session' }, { status: 500 });
  }
}
