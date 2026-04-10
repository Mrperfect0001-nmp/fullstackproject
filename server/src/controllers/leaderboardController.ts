import { Request, Response } from 'express';
import { Score } from '../models/Score';
import { User } from '../models/User';
import { Quiz } from '../models/Quiz';
import { asyncHandler } from '../utils/asyncHandler';
import { Types } from 'mongoose';

const getStartOfWeek = (): Date => {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1); // Monday as first day
  const start = new Date(now.setDate(diff));
  start.setHours(0, 0, 0, 0);
  return start;
};

export const globalLeaderboard = asyncHandler(async (_req: Request, res: Response) => {
  const users = await User.find({ 'stats.totalPoints': { $gt: 0 } })
    .sort({ 'stats.totalPoints': -1 })
    .limit(50)
    .select('_id username stats avatar')
    .lean();

  const leaderboard = users.map((user) => ({
    userId: user._id,
    username: user.username,
    avatar: user.avatar,
    points: user.stats.totalPoints,
  }));

  res.json({ leaderboard });
});

export const weeklyLeaderboard = asyncHandler(async (_req: Request, res: Response) => {
  const start = getStartOfWeek();

  const results = await Score.aggregate([
    { $match: { createdAt: { $gte: start } } },
    {
      $group: {
        _id: '$user',
        points: { $sum: '$totalScore' },
      },
    },
    { $sort: { points: -1 } },
    { $limit: 50 },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'user',
      },
    },
    { $unwind: '$user' },
    {
      $project: {
        _id: 0,
        userId: '$_id',
        username: '$user.username',
        avatar: '$user.avatar',
        points: 1,
      },
    },
  ]);

  res.json({ leaderboard: results });
});

export const categoryLeaderboard = asyncHandler(async (req: Request, res: Response) => {
  const { slug } = req.params;
  if (!slug) {
    return res.status(400).json({ success: false, error: 'Category slug is required' });
  }

  const quizIds = await Quiz.find({ category: await getCategoryId(slug) }).select('_id').lean();
  const quizzes = quizIds.map((q) => q._id);

  const results = await Score.aggregate([
    { $match: { quiz: { $in: quizzes } } },
    {
      $group: {
        _id: '$user',
        points: { $sum: '$totalScore' },
      },
    },
    { $sort: { points: -1 } },
    { $limit: 50 },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'user',
      },
    },
    { $unwind: '$user' },
    {
      $project: {
        _id: 0,
        userId: '$_id',
        username: '$user.username',
        avatar: '$user.avatar',
        points: 1,
      },
    },
  ]);

  res.json({ leaderboard: results });
});

import { Category } from '../models/Category';

const getCategoryId = async (slug: string): Promise<Types.ObjectId> => {
  const category = await Category.findOne({ slug }).select('_id').lean();
  if (!category) throw new Error('Category not found');
  return category._id as Types.ObjectId;
};
