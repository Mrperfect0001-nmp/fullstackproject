import { Request, Response } from 'express';
import { Category } from '../models/Category';
import { Quiz } from '../models/Quiz';
import { Question } from '../models/Question';
import { User } from '../models/User';
import { Score } from '../models/Score';
import { asyncHandler } from '../utils/asyncHandler';

export const getDashboard = asyncHandler(async (_req: Request, res: Response) => {
  const totalUsers = await User.countDocuments();
  const totalQuizzes = await Quiz.countDocuments();
  const totalScores = await Score.countDocuments();
  const totalCategories = await Category.countDocuments();

  const playsByDay = await Score.aggregate([
    {
      $group: {
        _id: {
          $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
        },
        plays: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
    { $limit: 30 },
  ]);

  const byCategory = await Quiz.aggregate([
    {
      $group: {
        _id: '$category',
        quizzes: { $sum: 1 },
      },
    },
    {
      $lookup: {
        from: 'categories',
        localField: '_id',
        foreignField: '_id',
        as: 'category',
      },
    },
    { $unwind: '$category' },
    {
      $project: {
        _id: 0,
        slug: '$category.slug',
        name: '$category.name',
        quizzes: 1,
      },
    },
  ]);

  res.json({
    success: true,
    data: {
      totals: { totalUsers, totalQuizzes, totalScores, totalCategories },
      playsByDay,
      quizzesByCategory: byCategory,
    },
  });
});

export const listUsers = asyncHandler(async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;

  const total = await User.countDocuments();
  const users = await User.find()
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .select('username email role isActive stats createdAt achievements')
    .lean();

  res.json({
    success: true,
    data: {
      users,
      pagination: { total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) },
    },
  });
});

export const updateUser = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { role, isActive } = req.body as { role?: string; isActive?: boolean };
  const user = await User.findById(id);
  if (!user) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }

  if (role) user.role = role as any;
  if (typeof isActive === 'boolean') user.isActive = isActive;

  await user.save();
  res.json({ success: true, data: { user } });
});

export const deleteUser = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  await User.findByIdAndDelete(id);
  res.json({ success: true, data: { message: 'User deleted' } });
});

export const listCategories = asyncHandler(async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;

  const total = await Category.countDocuments();
  const categories = await Category.find()
    .sort({ name: 1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  res.json({
    success: true,
    data: {
      categories,
      pagination: { total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) },
    },
  });
});

export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  const { name, slug, icon, color, isActive } = req.body as any;
  const existing = await Category.findOne({ slug });
  if (existing) {
    return res.status(400).json({ success: false, error: 'Category slug already exists' });
  }

  const category = await Category.create({ name, slug, icon, color, isActive: Boolean(isActive), quizCount: 0 });
  res.json({ success: true, data: { category } });
});

export const updateCategory = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { name, slug, icon, color, isActive } = req.body as any;
  const category = await Category.findById(id);
  if (!category) {
    return res.status(404).json({ success: false, error: 'Category not found' });
  }

  if (name) category.name = name;
  if (slug) category.slug = slug;
  if (icon) category.icon = icon;
  if (color) category.color = color;
  if (typeof isActive === 'boolean') category.isActive = isActive;

  await category.save();
  res.json({ success: true, data: { category } });
});

export const deleteCategory = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  await Category.findByIdAndDelete(id);
  res.json({ success: true, data: { message: 'Category deleted' } });
});

export const listQuizzes = asyncHandler(async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;

  const total = await Quiz.countDocuments();
  const quizzes = await Quiz.find()
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .populate('category', 'name slug icon')
    .lean();

  // Fetch questions for each quiz
  const quizzesWithQuestions = await Promise.all(
    quizzes.map(async (quiz: any) => {
      const questions = await Question.find({ quiz: quiz._id })
        .sort({ order: 1 })
        .lean();
      return {
        ...quiz,
        questions
      };
    })
  );

  res.json({
    success: true,
    data: {
      quizzes: quizzesWithQuestions,
      pagination: { total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) },
    },
  });
});

export const createQuiz = asyncHandler(async (req: Request, res: Response) => {
  const { title, slug, description, category, difficulty, timeLimit, passingScore, isPublished, isFeatured, questions } =
    req.body as any;

  const existing = await Quiz.findOne({ slug });
  if (existing) {
    return res.status(400).json({ success: false, error: 'Quiz slug already exists' });
  }

  const quiz = await Quiz.create({
    title,
    slug,
    description,
    category,
    difficulty,
    timeLimit,
    passingScore,
    questions: [],
    createdBy: req.user?.id,
    isPublished: Boolean(isPublished),
    isFeatured: Boolean(isFeatured),
    playCount: 0,
    avgRating: 0,
  });

  // Create questions if provided
  if (questions && Array.isArray(questions)) {
    const createdQuestions = await Promise.all(
      questions.map((q: any, index: number) =>
        Question.create({
          quiz: quiz._id,
          text: q.text,
          type: q.type || 'mcq',
          options: q.options || [],
          explanation: q.explanation || '',
          points: q.points || 10,
          order: index,
        })
      )
    );
    quiz.questions = createdQuestions.map(q => q._id);
    await quiz.save();
  }

  // Fetch the created quiz with category and questions populated
  const createdQuiz = await Quiz.findById(quiz._id)
    .populate('category', 'name slug icon color')
    .lean();
  
  const quizQuestions = await Question.find({ quiz: quiz._id })
    .sort({ order: 1 })
    .lean();

  res.json({ 
    success: true, 
    data: { 
      quiz: {
        ...createdQuiz,
        questions: quizQuestions
      }
    } 
  });
});

export const updateQuiz = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { questions, ...update } = req.body as any;
  const quiz = await Quiz.findById(id);
  if (!quiz) {
    return res.status(404).json({ success: false, error: 'Quiz not found' });
  }

  Object.assign(quiz, update);

  // Handle questions update
  if (questions && Array.isArray(questions)) {
    // Delete existing questions
    await Question.deleteMany({ quiz: id });

    // Create new questions
    const createdQuestions = await Promise.all(
      questions.map((q: any, index: number) =>
        Question.create({
          quiz: quiz._id,
          text: q.text,
          type: q.type || 'mcq',
          options: q.options || [],
          explanation: q.explanation || '',
          points: q.points || 10,
          order: index,
        })
      )
    );
    quiz.questions = createdQuestions.map(q => q._id);
  }

  await quiz.save();

  // Fetch the updated quiz with questions populated
  const updatedQuiz = await Quiz.findById(quiz._id)
    .populate('category', 'name slug icon color')
    .lean();
  
  const quizQuestions = await Question.find({ quiz: quiz._id })
    .sort({ order: 1 })
    .lean();

  res.json({ 
    success: true, 
    data: { 
      quiz: {
        ...updatedQuiz,
        questions: quizQuestions
      }
    } 
  });
});

export const deleteQuiz = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  await Quiz.findByIdAndDelete(id);
  res.json({ success: true, data: { message: 'Quiz deleted' } });
});

export const listQuestions = asyncHandler(async (req: Request, res: Response) => {
  const quizId = req.params.quizId;
  const questions = await Question.find({ quiz: quizId }).sort({ order: 1 }).lean();
  res.json({ success: true, data: { questions } });
});

export const createQuestion = asyncHandler(async (req: Request, res: Response) => {
  const quizId = req.params.quizId;
  const { text, type, options, explanation, points, order, imageUrl } = req.body as any;

  const question = await Question.create({
    quiz: quizId,
    text,
    type,
    options,
    explanation,
    points,
    order,
    imageUrl,
  });

  res.json({ success: true, data: { question } });
});

export const updateQuestion = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const update = req.body as any;
  const question = await Question.findById(id);
  if (!question) {
    return res.status(404).json({ success: false, error: 'Question not found' });
  }

  Object.assign(question, update);
  await question.save();

  res.json({ success: true, data: { question } });
});

export const deleteQuestion = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  await Question.findByIdAndDelete(id);
  res.json({ success: true, data: { message: 'Question deleted' } });
});
