import { Document, Schema, model, Types } from 'mongoose';

export type QuestionType = 'mcq' | 'true-false' | 'multi-select';

export interface IQuestionOption {
  text: string;
  isCorrect: boolean;
}

export interface IQuestion extends Document {
  quiz: Types.ObjectId;
  text: string;
  type: QuestionType;
  options: IQuestionOption[];
  explanation?: string;
  points: number;
  imageUrl?: string;
  order: number;
  sourceId?: string;
}

const QuestionOptionSchema = new Schema<IQuestionOption>({
  text: { type: String, required: true },
  isCorrect: { type: Boolean, required: true },
});

const QuestionSchema = new Schema<IQuestion>(
  {
    quiz: { type: Schema.Types.ObjectId, ref: 'Quiz', required: true, index: true },
    text: { type: String, required: true },
    type: { type: String, enum: ['mcq', 'true-false', 'multi-select'], required: true },
    options: { type: [QuestionOptionSchema], required: true, validate: (v: IQuestionOption[]) => v.length > 0 },
    explanation: { type: String },
    points: { type: Number, default: 10 },
    imageUrl: { type: String },
    order: { type: Number, required: true, default: 0 },
    sourceId: { type: String },
  },
  { timestamps: true }
);

QuestionSchema.index({ quiz: 1, order: 1 });

export const Question = model<IQuestion>('Question', QuestionSchema);
