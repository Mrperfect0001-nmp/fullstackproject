import { Document, Schema, model, Types } from 'mongoose';

export interface IScoreAnswer {
  questionId: Types.ObjectId;
  selected: string[];
  isCorrect: boolean;
  timeTaken: number;
}

export interface IScore extends Document {
  user: Types.ObjectId;
  quiz: Types.ObjectId;
  answers: IScoreAnswer[];
  totalScore: number;
  percentage: number;
  bonusPoints: number;
  isPassed: boolean;
}

const ScoreAnswerSchema = new Schema<IScoreAnswer>({
  questionId: { type: Schema.Types.ObjectId, ref: 'Question', required: true },
  selected: { type: [String], required: true, default: [] },
  isCorrect: { type: Boolean, required: true },
  timeTaken: { type: Number, required: true },
});

const ScoreSchema = new Schema<IScore>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    quiz: { type: Schema.Types.ObjectId, ref: 'Quiz', required: true, index: true },
    answers: { type: [ScoreAnswerSchema], default: [] },
    totalScore: { type: Number, required: true },
    percentage: { type: Number, required: true },
    bonusPoints: { type: Number, required: true },
    isPassed: { type: Boolean, required: true },
  },
  { timestamps: true }
);

ScoreSchema.index({ user: 1, quiz: 1 });
ScoreSchema.index({ user: 1, createdAt: -1 });

export const Score = model<IScore>('Score', ScoreSchema);
