import { Document, Schema, model, Types } from 'mongoose';

export type QuizDifficulty = 'easy' | 'medium' | 'hard';

export interface IQuiz extends Document {
  title: string;
  slug: string;
  description: string;
  category: Types.ObjectId;
  difficulty: QuizDifficulty;
  timeLimit: number;
  passingScore: number;
  questions: Types.ObjectId[];
  createdBy: Types.ObjectId;
  isPublished: boolean;
  isFeatured: boolean;
  playCount: number;
  avgRating: number;
}

const QuizSchema = new Schema<IQuiz>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    description: { type: String, required: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'easy' },
    timeLimit: { type: Number, default: 30 },
    passingScore: { type: Number, default: 70 },
    questions: [{ type: Schema.Types.ObjectId, ref: 'Question' }],
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    isPublished: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    playCount: { type: Number, default: 0 },
    avgRating: { type: Number, default: 0 },
  },
  { timestamps: true }
);

QuizSchema.index({ slug: 1 });
QuizSchema.index({ category: 1 });
QuizSchema.index({ isPublished: 1, isFeatured: 1 });

export const Quiz = model<IQuiz>('Quiz', QuizSchema);
