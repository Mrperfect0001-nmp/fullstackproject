import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import { User } from '../models/User';
import { asyncHandler } from '../utils/asyncHandler';
import { createAccessToken, createRefreshToken, verifyRefreshToken } from '../services/tokenService';

const refreshCookieName = 'refreshToken';

const setRefreshCookie = (res: Response, token: string): void => {
  const isSecure = process.env.NODE_ENV === 'production';
  res.cookie(refreshCookieName, token, {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/api',
  });
};

export const register = asyncHandler(async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, error: errors.array()[0].msg });
  }

  const { username, email, password } = req.body;

  const existing = await User.findOne({ $or: [{ email }, { username }] });
  if (existing) {
    return res.status(400).json({ success: false, error: 'Email or username already in use' });
  }

  const user = new User({ username, email, password });
  const saved = await user.save();

  const accessToken = createAccessToken({ sub: saved.id, role: saved.role });
  const refreshToken = createRefreshToken({ sub: saved.id, role: saved.role });
  saved.refreshToken = refreshToken;
  await saved.save();

  setRefreshCookie(res, refreshToken);

  res.json({ success: true, data: { user: saved, accessToken } });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, error: errors.array()[0].msg });
  }

  const { email, password } = req.body;
  const user = await User.findOne({ $or: [{ email }, { username: email }] }).select('+password +refreshToken');
  if (!user) {
    return res.status(401).json({ success: false, error: 'Invalid credentials' });
  }

  const isValid = await user.comparePassword(password);
  if (!isValid) {
    return res.status(401).json({ success: false, error: 'Invalid credentials' });
  }

  const accessToken = createAccessToken({ sub: user.id, role: user.role });
  const refreshToken = createRefreshToken({ sub: user.id, role: user.role });
  user.refreshToken = refreshToken;
  await user.save();

  setRefreshCookie(res, refreshToken);

  res.json({ success: true, data: { user, accessToken } });
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  res.clearCookie(refreshCookieName, { path: '/api' });
  res.json({ success: true, data: { message: 'Logged out' } });
});

export const refreshToken = asyncHandler(async (req: Request, res: Response) => {
  const token = req.cookies?.[refreshCookieName];
  if (!token) {
    return res.status(401).json({ success: false, error: 'No refresh token' });
  }

  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    return res.status(401).json({ success: false, error: 'Invalid refresh token' });
  }

  const user = await User.findById(payload.sub).select('+refreshToken');
  if (!user || user.refreshToken !== token) {
    return res.status(401).json({ success: false, error: 'Invalid refresh token' });
  }

  const accessToken = createAccessToken({ sub: user.id, role: user.role });
  const newRefreshToken = createRefreshToken({ sub: user.id, role: user.role });
  user.refreshToken = newRefreshToken;
  await user.save();

  setRefreshCookie(res, newRefreshToken);

  res.json({ success: true, data: { accessToken } });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }

  const user = await User.findById(userId);
  if (!user) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }

  res.json({ success: true, data: { user } });
});
