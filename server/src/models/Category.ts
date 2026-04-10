import { Document, Schema, model } from 'mongoose';

export interface ICategory extends Document {
  name: string;
  slug: string;
  icon: string;
  color: string;
  isActive: boolean;
  quizCount: number;
}

const CategorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    icon: { type: String, required: true },
    color: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    quizCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

CategorySchema.index({ slug: 1 });
CategorySchema.index({ isActive: 1 });

export const Category = model<ICategory>('Category', CategorySchema);
