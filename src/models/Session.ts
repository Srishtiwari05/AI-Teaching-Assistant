import mongoose, { Schema, Document } from 'mongoose';

export interface ISession extends Document {
  teacherId?: string; // Optional for MVP
  subject: string;
  grade: number;
  topic: string;
  status: 'active' | 'paused' | 'completed';
  commandCount: number;
  lessonsGenerated: number;
  quizzesGenerated: number;
  startedAt: Date;
  endedAt?: Date;
}

const SessionSchema = new Schema<ISession>(
  {
    teacherId: { type: String, default: 'demo_teacher' },
    subject: { type: String, required: true },
    grade: { type: Number, required: true },
    topic: { type: String, default: '' },
    status: {
      type: String,
      enum: ['active', 'paused', 'completed'],
      default: 'active',
    },
    commandCount: { type: Number, default: 0 },
    lessonsGenerated: { type: Number, default: 0 },
    quizzesGenerated: { type: Number, default: 0 },
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.models.Session || mongoose.model<ISession>('Session', SessionSchema);
