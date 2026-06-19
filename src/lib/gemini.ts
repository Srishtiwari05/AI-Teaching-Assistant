import { GoogleGenerativeAI } from '@google/generative-ai';
import { LessonContent, QuizQuestion, ParsedIntent } from './types';
import { buildLessonPrompt, buildQuizPrompt, buildIntentPrompt } from './prompts';

function getGenAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not set in environment variables');
  }
  return new GoogleGenerativeAI(apiKey);
}

function getModel() {
  const genAI = getGenAI();
  return genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: {
      temperature: 0.7,
      topP: 0.9,
      maxOutputTokens: 4096,
    },
  });
}

/**
 * Clean a JSON string response from Gemini — strip markdown fences if present.
 */
function cleanJsonResponse(text: string): string {
  let cleaned = text.trim();
  // Remove markdown code fences
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.slice(7);
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.slice(3);
  }
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.slice(0, -3);
  }
  return cleaned.trim();
}

/**
 * Detect intent from a teacher's voice transcript.
 */
export async function detectIntent(transcript: string): Promise<ParsedIntent> {
  try {
    const model = getModel();
    const prompt = buildIntentPrompt(transcript);
    
    console.log('[Gemini] Sending intent detection request...');
    const result = await model.generateContent(prompt);
    const text = result.response.text();

    console.log('[Gemini] Intent response received:', text.slice(0, 100) + '...');

    const parsed = JSON.parse(cleanJsonResponse(text));

    const intent = parsed.intent || 'UNKNOWN';
    const confidence = Math.max(0, Math.min(1, parsed.confidence || 0.5));

    return {
      intent,
      entities: {
        topic: parsed.entities?.topic || null,
        grade: parsed.entities?.grade || 6,
        count: parsed.entities?.count || 5,
        difficulty: parsed.entities?.difficulty || 'easy',
        subject: parsed.entities?.subject || 'General',
      },
      confidence,
    };
  } catch (error) {
    console.error('[Gemini] Intent detection error:', error);
    return {
      intent: 'UNKNOWN',
      entities: {
        topic: undefined,
        grade: 6,
        count: 5,
        difficulty: 'easy',
        subject: 'General',
      },
      confidence: 0,
    };
  }
}

/**
 * Generate a lesson on a given topic for a class.
 */
export async function generateLesson(
  topic: string,
  grade: number = 6,
  subject: string = 'Science'
): Promise<LessonContent> {
  try {
    const model = getModel();
    const prompt = buildLessonPrompt(topic, grade, subject);

    console.log(`[Gemini] Generating lesson for topic="${topic}", grade=${grade}, subject="${subject}"`);
    
    let result;
    try {
      result = await model.generateContent(prompt);
    } catch (apiError) {
      console.error('[Gemini] API call failed:', apiError);
      throw new Error(`Gemini API error: ${apiError instanceof Error ? apiError.message : 'Unknown API error'}`);
    }

    const text = result.response.text();
    console.log('[Gemini] Lesson response received:', text.slice(0, 150) + '...');

    let parsed;
    try {
      parsed = JSON.parse(cleanJsonResponse(text));
    } catch (jsonError) {
      console.error('[Gemini] JSON parse error:', jsonError);
      console.error('[Gemini] Raw response:', text);
      throw new Error(`Failed to parse Gemini response as JSON: ${jsonError instanceof Error ? jsonError.message : 'Unknown JSON error'}`);
    }

    return {
      title: parsed.title || `${topic} — Class ${grade}`,
      explanation: parsed.explanation || '',
      keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
      diagram: {
        type: parsed.diagram?.type || 'flowchart',
        mermaidCode: parsed.diagram?.mermaidCode || undefined,
        description: parsed.diagram?.description || '',
      },
      funFact: parsed.funFact || undefined,
      realWorldExample: parsed.realWorldExample || undefined,
    };
  } catch (error) {
    console.error('[Gemini] generateLesson error:', error);
    throw error;
  }
}

/**
 * Generate quiz questions on a given topic.
 */
export async function generateQuiz(
  topic: string,
  grade: number = 6,
  subject: string = 'Science',
  count: number = 5,
  difficulty: string = 'easy'
): Promise<{ questions: QuizQuestion[]; timeLimitSeconds: number }> {
  try {
    const model = getModel();
    const prompt = buildQuizPrompt(topic, grade, subject, count, difficulty);

    console.log(`[Gemini] Generating quiz: topic="${topic}", grade=${grade}, subject="${subject}", count=${count}, difficulty="${difficulty}"`);

    let result;
    try {
      result = await model.generateContent(prompt);
    } catch (apiError) {
      console.error('[Gemini] Quiz API call failed:', apiError);
      throw new Error(`Gemini API error: ${apiError instanceof Error ? apiError.message : 'Unknown API error'}`);
    }

    const text = result.response.text();
    console.log('[Gemini] Quiz response received:', text.slice(0, 150) + '...');

    let parsed;
    try {
      parsed = JSON.parse(cleanJsonResponse(text));
    } catch (jsonError) {
      console.error('[Gemini] Quiz JSON parse error:', jsonError);
      console.error('[Gemini] Raw response:', text);
      throw new Error(`Failed to parse quiz response as JSON: ${jsonError instanceof Error ? jsonError.message : 'Unknown JSON error'}`);
    }

    // Validate questions array
    if (!Array.isArray(parsed.questions)) {
      throw new Error('Quiz response does not contain valid questions array');
    }

    return {
      questions: parsed.questions || [],
      timeLimitSeconds: parsed.timeLimitSeconds || 120,
    };
  } catch (error) {
    console.error('[Gemini] generateQuiz error:', error);
    throw error;
  }
}
