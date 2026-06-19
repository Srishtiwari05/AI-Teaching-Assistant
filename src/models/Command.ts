import mongoose, { Schema, Document } from 'mongoose';

export interface ICommand extends Document {
  sessionId?: string;
  rawTranscript: string;
  intent: string;
  entities: {
    topic?: string;
    grade?: number;
    count?: number;
    difficulty?: string;
    subject?: string;
  };
  processingTimeMs: number;
}

const CommandSchema = new Schema<ICommand>(
  {
    sessionId: { type: String, ref: 'Session' },
    rawTranscript: { type: String, required: true },
    intent: { type: String, required: true },
    entities: {
      topic: String,
      grade: Number,
      count: Number,
      difficulty: String,
      subject: String,
    },
    processingTimeMs: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.models.Command || mongoose.model<ICommand>('Command', CommandSchema);
