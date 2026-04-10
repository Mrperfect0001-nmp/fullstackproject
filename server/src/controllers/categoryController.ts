import { Request, Response } from 'express';
import { Category } from '../models/Category';
import { Question } from '../models/Question';
import { Quiz } from '../models/Quiz';
import { asyncHandler } from '../utils/asyncHandler';

export const getCategories = asyncHandler(async (_req: Request, res: Response) => {
  const categories = await Category.find({ isActive: true }).sort({ name: 1 }).lean();
  
  // Fetch recent questions for each category
  const categoriesWithQuestions = await Promise.all(
    categories.map(async (cat: any) => {
      try {
        // Find quizzes in this category
        const quizzes = await Quiz.find({ category: cat._id, isPublished: true })
          .select('_id')
          .lean();
        
        const quizIds = quizzes.map((q: any) => q._id);
        
        // Get recent questions from these quizzes
        const recentQuestions = quizIds.length > 0
          ? await Question.find({ quiz: { $in: quizIds } })
              .select('text type options explanation')
              .sort({ createdAt: -1 })
              .limit(3)
              .lean()
          : [];

        return {
          ...cat,
          recentQuestions: recentQuestions || []
        };
      } catch (err) {
        console.error(`Error fetching questions for category ${cat._id}:`, err);
        return {
          ...cat,
          recentQuestions: []
        };
      }
    })
  );

  res.json({ success: true, data: { categories: categoriesWithQuestions } });
});
