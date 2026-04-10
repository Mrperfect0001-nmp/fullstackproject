import { Request, Response } from 'express';
import { Quiz } from '../models/Quiz';
import { Question } from '../models/Question';
import { Category } from '../models/Category';
import { asyncHandler } from '../utils/asyncHandler';
import {
  fetchTriviaQuestions,
  FetchOptions,
  NormalizedQuestion,
} from '../services/trivia-import.service';
import { getCategoryIdBySlug } from '../config/trivia-categories.config';

export interface ImportCriteriaDto {
  source: 'opentdb' | 'trivia-api' | 'auto';
  amount: number;
  difficulty: 'easy' | 'medium' | 'hard';
  type?: 'multiple' | 'boolean' | 'both';
  opentdbCategoryId?: number;
  triviaApiCategory?: string;
  categorySlug?: string;
}

export interface GenerateQuizDto extends ImportCriteriaDto {
  quizTitle: string;
  quizDescription?: string;
  categorySlug: string;
  timeLimit?: number;
  passingScore?: number;
  publishMode?: 'draft' | 'published';
}

const resolveCategoryCriteria = (criteria: ImportCriteriaDto): ImportCriteriaDto => {
  const nextCriteria = { ...criteria };

  if (criteria.categorySlug) {
    const opentdbCategoryId = getCategoryIdBySlug(criteria.categorySlug, 'opentdb');
    const triviaApiCategory = getCategoryIdBySlug(criteria.categorySlug, 'trivia-api');

    if (!nextCriteria.opentdbCategoryId && opentdbCategoryId) {
      nextCriteria.opentdbCategoryId = Number(opentdbCategoryId);
    }
    if (!nextCriteria.triviaApiCategory && triviaApiCategory) {
      nextCriteria.triviaApiCategory = String(triviaApiCategory);
    }
  }

  return nextCriteria;
};

async function fetchFromBothAPIs(
  criteria: ImportCriteriaDto
): Promise<{ questions: NormalizedQuestion[]; source: string }> {
  if (criteria.source === 'auto') {
    try {
      const questions = await fetchTriviaQuestions({
        source: 'opentdb',
        amount: criteria.amount,
        difficulty: criteria.difficulty,
        type: criteria.type as any,
        opentdbCategoryId: criteria.opentdbCategoryId,
        categorySlug: criteria.categorySlug,
      });
      return { questions, source: 'opentdb' };
    } catch (err) {
      console.log('OpenTDB failed, trying The Trivia API');
      const questions = await fetchTriviaQuestions({
        source: 'trivia-api',
        amount: criteria.amount,
        difficulty: criteria.difficulty,
        type: criteria.type as any,
        triviaApiCategory: criteria.triviaApiCategory,
        categorySlug: criteria.categorySlug,
      });
      return { questions, source: 'trivia-api' };
    }
  }

  const questions = await fetchTriviaQuestions({
    source: criteria.source,
    amount: criteria.amount,
    difficulty: criteria.difficulty,
    type: criteria.type as any,
    opentdbCategoryId: criteria.opentdbCategoryId,
    triviaApiCategory: criteria.triviaApiCategory,
    categorySlug: criteria.categorySlug,
  });

  return { questions, source: criteria.source };
}

export const previewImport = asyncHandler(async (req: Request, res: Response) => {
  const criteria: ImportCriteriaDto = req.body;

  console.log('Preview request received:', criteria);

  if (!criteria.amount || criteria.amount < 5 || criteria.amount > 50) {
    return res.status(400).json({
      success: false,
      error: 'Amount must be between 5 and 50',
    });
  }

  if (!criteria.difficulty || !['easy', 'medium', 'hard'].includes(criteria.difficulty)) {
    return res.status(400).json({
      success: false,
      error: 'Difficulty must be easy, medium, or hard',
    });
  }

  try {
    const resolved = resolveCategoryCriteria(criteria);
    console.log('Fetching questions from APIs...', resolved);
    const { questions } = await fetchFromBothAPIs(resolved);
    console.log(`Fetched ${questions.length} questions`);

    const summary = {
      total: questions.length,
      easy: questions.filter((q) => q.difficulty === 'easy').length,
      medium: questions.filter((q) => q.difficulty === 'medium').length,
      hard: questions.filter((q) => q.difficulty === 'hard').length,
      mcq: questions.filter((q) => q.type === 'mcq').length,
      trueFalse: questions.filter((q) => q.type === 'true-false').length,
    };

    res.json({
      success: true,
      data: {
        questions,
        summary,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to fetch questions from trivia APIs';
    console.error('Preview error:', error);
    res.status(500).json({
      success: false,
      error: message,
    });
  }
});

export const saveImport = asyncHandler(async (req: Request, res: Response) => {
  const { quizId, questions } = req.body as {
    quizId: string;
    questions: NormalizedQuestion[];
  };

  if (!quizId || !questions || !Array.isArray(questions)) {
    return res.status(400).json({
      success: false,
      error: 'quizId and questions array are required',
    });
  }

  const quiz = await Quiz.findById(quizId);
  if (!quiz) {
    return res.status(404).json({
      success: false,
      error: 'Quiz not found',
    });
  }

  const existingQuestionIds = quiz.questions || [];
  const existingSourceIds = await Question.find({
    _id: { $in: existingQuestionIds },
  }).select('sourceId');

  const existingSourceIdSet = new Set(
    existingSourceIds.map((q) => q.sourceId).filter((id): id is string => !!id)
  );

  const newQuestions = questions.filter((q) => !existingSourceIdSet.has(q.sourceId));

  if (newQuestions.length === 0) {
    return res.json({
      success: true,
      data: {
        imported: 0,
        skipped: questions.length,
      },
    });
  }

  const order = (quiz.questions?.length || 0) + 1;
  const createdQuestions = await Question.insertMany(
    newQuestions.map((q, idx) => ({
      quiz: quizId,
      text: q.questionText,
      type: q.type === 'true-false' ? 'true-false' : 'mcq',
      options: q.options,
      difficulty: q.difficulty,
      points: q.points,
      explanation: q.explanation,
      order: order + idx,
      sourceId: q.sourceId,
    }))
  );

  const newQuestionIds = createdQuestions.map((q) => q._id);
  quiz.questions = [...existingQuestionIds, ...newQuestionIds];
  await quiz.save();

  res.json({
    success: true,
    data: {
      imported: newQuestions.length,
      skipped: questions.length - newQuestions.length,
    },
  });
});

export const generateQuiz = asyncHandler(async (req: Request, res: Response) => {
  const dto: GenerateQuizDto = req.body;
  const skipFetch = (req.body as any).skipFetch;
  const providedQuestions = (req.body as any).questions;

  if (
    !dto.quizTitle ||
    !dto.categorySlug ||
    !dto.difficulty ||
    !dto.amount ||
    dto.amount < 5 ||
    dto.amount > 50
  ) {
    return res.status(400).json({
      success: false,
      error: 'Invalid input: title, category, difficulty, and amount (5-50) required',
    });
  }

  const category = await Category.findOne({ slug: dto.categorySlug });
  if (!category) {
    return res.status(404).json({
      success: false,
      error: `Category '${dto.categorySlug}' not found`,
    });
  }

  try {
    let questions: NormalizedQuestion[];

    const resolvedDto = resolveCategoryCriteria(dto);
    if (skipFetch && providedQuestions && Array.isArray(providedQuestions)) {
      questions = providedQuestions;
    } else {
      const response = await fetchFromBothAPIs(resolvedDto);
      questions = response.questions;
    }

    if (questions.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No questions returned from trivia APIs. Try different filters.',
      });
    }

    const slug = dto.quizTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const quiz = await Quiz.create({
      title: dto.quizTitle,
      slug,
      description: dto.quizDescription || '',
      category: category._id,
      difficulty: dto.difficulty,
      timeLimit: dto.timeLimit || 30,
      passingScore: dto.passingScore || 60,
      isPublished: dto.publishMode === 'published',
      isFeatured: false,
      createdBy: req.user?.id,
    });

    const createdQuestions = await Question.insertMany(
      questions.map((q, idx) => ({
        quiz: quiz._id,
        text: q.questionText,
        type: q.type === 'true-false' ? 'true-false' : 'mcq',
        options: q.options,
        difficulty: q.difficulty,
        points: q.points,
        explanation: q.explanation,
        order: idx + 1,
        sourceId: q.sourceId,
      }))
    );

    quiz.questions = createdQuestions.map((q) => q._id);
    await quiz.save();

    const populatedQuiz = await quiz.populate('category', 'name slug icon color');

    res.json({
      success: true,
      data: {
        quiz: populatedQuiz,
        questionCount: createdQuestions.length,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to generate quiz from trivia APIs';
    res.status(500).json({
      success: false,
      error: message,
    });
  }
});
