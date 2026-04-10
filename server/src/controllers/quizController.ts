import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { Quiz } from '../models/Quiz';
import { Question } from '../models/Question';
import { Category } from '../models/Category';
import { asyncHandler } from '../utils/asyncHandler';
import { config } from '../config/config';

const shuffleArray = <T>(arr: T[]): T[] => {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

const getCurrentUserRole = (req: Request): string | null => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.split(' ')[1];
  try {
    const payload = jwt.verify(token, config.jwtSecret) as { sub: string; role: string };
    return payload.role;
  } catch {
    return null;
  }
};

const omitCorrect = (question: any) => {
  const q = { ...question };
  if (q.options) {
    q.options = q.options.map((o: any) => {
      const { isCorrect, ...rest } = o;
      return rest;
    });
  }
  return q;
};

export const listQuizzes = asyncHandler(async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const categorySlug = req.query.category as string;
  const difficulty = req.query.difficulty as string;
  const q = (req.query.q as string) || '';

  const filter: any = {};

  const role = getCurrentUserRole(req);
  if (role !== 'admin') {
    filter.isPublished = true;
  }

  if (categorySlug) {
    const category = await Category.findOne({ slug: categorySlug }).lean();
    if (category) {
      filter.category = category._id;
    } else {
      // if category slug not found, return empty
      return res.json({
        success: true,
        data: {
          quizzes: [],
          pagination: { total: 0, page, limit, pages: 1 },
        },
      });
    }
  }

  if (difficulty) filter.difficulty = difficulty;

  if (q) {
    filter.$or = [
      { title: { $regex: q, $options: 'i' } },
      { description: { $regex: q, $options: 'i' } },
    ];
  }

  const total = await Quiz.countDocuments(filter);
  const quizzes = await Quiz.find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .populate('category', 'name slug icon color')
    .lean();

  res.json({
    success: true,
    data: {
      quizzes,
      pagination: {
        total,
        page,
        limit,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  });
});

export const listFeaturedQuizzes = asyncHandler(async (_req: Request, res: Response) => {
  const quizzes = await Quiz.find({ isPublished: true, isFeatured: true })
    .sort({ createdAt: -1 })
    .limit(20)
    .populate('category', 'name slug icon color')
    .lean();

  res.json({ success: true, data: { quizzes } });
});

export const getQuizBySlug = asyncHandler(async (req: Request, res: Response) => {
  const { slug } = req.params;
  if (!slug) {
    return res.status(400).json({ success: false, error: 'Quiz slug is required' });
  }

  const quiz = await Quiz.findOne({ slug, isPublished: true })
    .populate('category', 'name slug icon color')
    .lean();
  if (!quiz) {
    return res.status(404).json({ success: false, error: 'Quiz not found' });
  }

  const questions = await Question.find({ quiz: quiz._id })
    .sort({ order: 1 })
    .lean();

  const sanitizedQuestions = questions.map((q) => omitCorrect({
    ...q,
    options: shuffleArray(q.options as any[]),
  }));

  res.json({
    success: true,
    data: {
      quiz: {
        ...quiz,
        questions: sanitizedQuestions,
      },
    },
  });
});
