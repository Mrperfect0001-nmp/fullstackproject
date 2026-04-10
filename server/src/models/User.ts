import bcrypt from 'bcryptjs';
import { Document, Schema, model } from 'mongoose';

export type UserRole = 'user' | 'moderator' | 'admin';

export interface IUserStats {
  totalPoints: number;
  totalQuizzes: number;
  avgScore: number;
  streak: number;
}

export interface IUserAchievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  points: number;
  earnedAt: Date;
}

export interface IUser extends Document {
  username: string;
  email: string;
  password: string;
  role: UserRole;
  stats: IUserStats;
  achievements: IUserAchievement[];
  refreshToken?: string;
  avatar?: string;
  isActive: boolean;
  comparePassword(candidate: string): Promise<boolean>;
  toJSON(): Record<string, unknown>;
}

const UserStatsSchema = new Schema<IUserStats>({
  totalPoints: { type: Number, default: 0 },
  totalQuizzes: { type: Number, default: 0 },
  avgScore: { type: Number, default: 0 },
  streak: { type: Number, default: 0 },
});

const UserAchievementSchema = new Schema<IUserAchievement>({
  id: { type: String, required: true },
  name: { type: String, required: true },
  description: { type: String, required: true },
  icon: { type: String, required: true },
  points: { type: Number, required: true },
  earnedAt: { type: Date, required: true, default: () => new Date() },
});

const UserSchema = new Schema<IUser>(
  {
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['user', 'moderator', 'admin'], default: 'user' },
    stats: { type: UserStatsSchema, default: () => ({}) },
    achievements: { type: [UserAchievementSchema], default: [] },
    refreshToken: { type: String, select: false },
    avatar: { type: String },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

UserSchema.pre<IUser>('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

UserSchema.methods.comparePassword = function (candidate: string) {
  return bcrypt.compare(candidate, this.password);
};

UserSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.refreshToken;
  return obj;
};

UserSchema.index({ role: 1 });
UserSchema.index({ 'stats.totalPoints': -1 });

export const User = model<IUser>('User', UserSchema);
