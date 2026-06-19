/* ===== TYPES & INTERFACES ===== */

// --- Intent Types ---
export type Intent = 'EXPLAIN' | 'QUIZ' | 'TRANSLATE' | 'REPEAT' | 'SHOW_ANSWERS' | 'NEXT' | 'UNKNOWN';

export type Difficulty = 'easy' | 'medium' | 'hard';
export type Language = 'hi' | 'en' | 'hinglish';
export type ScreenState = 'home' | 'listening' | 'processing' | 'lesson' | 'quiz' | 'results';

// --- Parsed Intent ---
export interface ParsedIntent {
  intent: Intent;
  entities: {
    topic?: string;
    grade?: number;
    count?: number;
    difficulty?: Difficulty;
    subject?: string;
  };
  confidence: number;
}

// --- Lesson Types ---
export interface LessonDiagram {
  type: 'flowchart' | 'labeled_diagram' | 'comparison_table' | 'timeline';
  mermaidCode?: string;
  description: string;
}

export interface LessonContent {
  title: string;
  explanation: string;
  keyPoints: string[];
  diagram: LessonDiagram;
  funFact?: string;
  realWorldExample?: string;
}

export interface Lesson {
  id: string;
  topic: string;
  grade: number;
  subject: string;
  content: LessonContent;
  language: Language;
  createdAt: string;
}

// --- Quiz Types ---
export interface QuizOption {
  label: 'A' | 'B' | 'C' | 'D';
  text: string;
}

export interface QuizQuestion {
  questionNumber: number;
  questionText: string;
  options: QuizOption[];
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  difficulty: Difficulty;
}

export interface Quiz {
  id: string;
  topic: string;
  grade: number;
  subject: string;
  questions: QuizQuestion[];
  totalQuestions: number;
  timeLimitSeconds: number;
  status: 'created' | 'in_progress' | 'completed';
  createdAt: string;
}

// --- Classroom State ---
export interface ClassroomState {
  screen: ScreenState;
  isListening: boolean;
  transcript: string;
  interimTranscript: string;
  parsedIntent: ParsedIntent | null;
  currentLesson: Lesson | null;
  currentQuiz: Quiz | null;
  currentQuestionIndex: number;
  showAnswers: boolean;
  isProcessing: boolean;
  error: string | null;
  sessionHistory: Array<{
    type: 'lesson' | 'quiz';
    topic: string;
    timestamp: string;
  }>;
}

// --- API Response ---
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    suggestion?: string;
  };
}
