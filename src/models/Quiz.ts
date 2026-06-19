import mongoose, { Schema, Document } from 'mongoose';

export interface IQuiz extends Document {
  sessionId?: string;
  topic: string;
  grade: number;
  subject: string;
  questions: {
    questionNumber: number;
    questionText: string;
    options: {
      label: string;
      text: string;
    }[];
    correctAnswer: string;
    explanation: string;
    difficulty: string;
  }[];
  totalQuestions: number;
  timeLimitSeconds: number;
}

const QuizSchema = new Schema<IQuiz>(
  {
    sessionId: { type: String, ref: 'Session' },
    topic: { type: String, required: true },
    grade: { type: Number, required: true },
    subject: { type: String, required: true },
    questions: [
      {
        questionNumber: Number,
        questionText: String,
        options: [
          {
            label: String,
            text: String,
          },
        ],
        correctAnswer: String,
        explanation: String,
        difficulty: String,
      },
    ],
    totalQuestions: { type: Number, required: true },
    timeLimitSeconds: { type: Number, default: 120 },
  },
  { timestamps: true }
);

export default mongoose.models.Quiz || mongoose.model<IQuiz>('Quiz', QuizSchema);
