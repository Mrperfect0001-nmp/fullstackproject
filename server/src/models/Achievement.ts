import { Document, Schema, model } from 'mongoose';

export interface IAchievement extends Document {
  name: string;
  description: string;
  icon: string;
  condition: string;
  points: number;
}

const AchievementSchema = new Schema<IAchievement>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, required: true },
    icon: { type: String, required: true },
    condition: { type: String, required: true },
    points: { type: Number, required: true },
  },
  { timestamps: true }
);

AchievementSchema.index({ name: 1 });

export const Achievement = model<IAchievement>('Achievement', AchievementSchema);
