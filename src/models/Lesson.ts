import mongoose, { Schema, Document } from 'mongoose';

export interface ILesson extends Document {
  sessionId?: string;
  topic: string;
  grade: number;
  subject: string;
  content: {
    title: string;
    explanation: string;
    keyPoints: string[];
    diagram: {
      type: string;
      mermaidCode?: string;
      description: string;
    };
    funFact?: string;
    realWorldExample?: string;
  };
  language: string;
}

const LessonSchema = new Schema<ILesson>(
  {
    sessionId: { type: String, ref: 'Session' },
    topic: { type: String, required: true },
    grade: { type: Number, required: true },
    subject: { type: String, required: true },
    content: {
      title: { type: String, required: true },
      explanation: { type: String, required: true },
      keyPoints: [{ type: String }],
      diagram: {
        type: { type: String, default: 'flowchart' },
        mermaidCode: String,
        description: String,
      },
      funFact: String,
      realWorldExample: String,
    },
    language: { type: String, default: 'hinglish' },
  },
  { timestamps: true }
);

export default mongoose.models.Lesson || mongoose.model<ILesson>('Lesson', LessonSchema);
