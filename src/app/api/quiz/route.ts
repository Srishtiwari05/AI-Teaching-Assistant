import { NextRequest, NextResponse } from 'next/server';
import { generateQuiz } from '@/lib/ai';
import { connectToDatabase } from '@/lib/db';
import Quiz from '@/models/Quiz';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      topic, 
      grade = 6, 
      subject = 'Science', 
      count = 5, 
      difficulty = 'easy', 
      sessionId 
    } = body;

    // Validation
    if (!topic || typeof topic !== 'string' || topic.trim().length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'MISSING_TOPIC',
            message: 'Topic is required for quiz generation',
            suggestion: 'Please provide a topic like "Photosynthesis" or "Water Cycle"',
          },
        },
        { status: 400 }
      );
    }

    // Validate and normalize parameters
    const validGrade = Number.isInteger(grade) && grade > 0 && grade <= 12 ? grade : 6;
    const validCount = Number.isInteger(count) && count > 0 && count <= 20 ? count : 5;
    const validDifficulty = ['easy', 'medium', 'hard'].includes(difficulty) ? difficulty : 'easy';
    const validSubject = subject && typeof subject === 'string' ? subject : 'Science';

    console.log(`[Quiz API] Generating quiz for topic="${topic}", grade=${validGrade}, subject="${validSubject}", count=${validCount}, difficulty="${validDifficulty}"`);

    const startTime = Date.now();
    const quizData = await generateQuiz(topic, validGrade, validSubject, validCount, validDifficulty);
    const processingTimeMs = Date.now() - startTime;

    // Validate quiz data
    if (!quizData.questions || !Array.isArray(quizData.questions) || quizData.questions.length === 0) {
      throw new Error('Failed to generate valid quiz questions');
    }

    let quizId = `quiz_${Date.now()}`;
    try {
      const db = await connectToDatabase();
      if (db) {
        const savedQuiz = await Quiz.create({
          sessionId,
          topic,
          grade: validGrade,
          subject: validSubject,
          questions: quizData.questions,
          totalQuestions: quizData.questions.length,
          timeLimitSeconds: quizData.timeLimitSeconds || 120,
        });
        quizId = savedQuiz._id.toString();
        console.log(`[Quiz API] Quiz saved to DB with ID: ${quizId}`);
      }
    } catch (dbError) {
      console.warn('[Quiz API] Could not save quiz to DB:', dbError);
      // Continue without saving to DB - still return the quiz
    }

    const quiz = {
      id: quizId,
      topic,
      grade: validGrade,
      subject: validSubject,
      questions: quizData.questions,
      totalQuestions: quizData.questions.length,
      timeLimitSeconds: quizData.timeLimitSeconds || 120,
      status: 'created' as const,
      createdAt: new Date().toISOString(),
    };

    return NextResponse.json({
      success: true,
      data: {
        quiz,
        processingTimeMs,
      },
    });
  } catch (error) {
    console.error('[Quiz API] Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'QUIZ_GENERATION_ERROR',
          message: error instanceof Error ? error.message : 'An unexpected error occurred',
          suggestion: 'Please try again with a different topic. Make sure your API key is valid.',
        },
      },
      { status: 500 }
    );
  }
}

