import { Request, Response } from 'express';
import { User } from '../models/User';
import { Score } from '../models/Score';
import { asyncHandler } from '../utils/asyncHandler';

export const getProfile = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }

  const user = await User.findById(userId).lean();
  if (!user) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }

  const recent = await Score.find({ user: user._id })
    .sort({ createdAt: -1 })
    .limit(10)
    .populate({ path: 'quiz', select: 'title slug' })
    .lean();

  res.json({ success: true, data: { user, recentScores: recent } });
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }

  const { username, avatar } = req.body as { username?: string; avatar?: string };
  const user = await User.findById(userId);
  if (!user) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }

  if (username) user.username = username;
  if (avatar) user.avatar = avatar;

  await user.save();

  res.json({ success: true, data: { user } });
});

export const getPublicProfile = asyncHandler(async (req: Request, res: Response) => {
  const { username } = req.params;
  if (!username) {
    return res.status(400).json({ success: false, error: 'Username is required' });
  }

  const user = await User.findOne({ username, isActive: true })
    .select('username avatar stats achievements')
    .lean();
  if (!user) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }

  const recent = await Score.find({ user: user._id })
    .sort({ createdAt: -1 })
    .limit(5)
    .populate({ path: 'quiz', select: 'title slug' })
    .lean();

  res.json({ success: true, data: { user, recentScores: recent } });
});
