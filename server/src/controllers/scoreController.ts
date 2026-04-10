import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { Quiz } from '../models/Quiz';
import { Question } from '../models/Question';
import { Score } from '../models/Score';
import { User } from '../models/User';
import { asyncHandler } from '../utils/asyncHandler';

const getStreakMultiplier = (streak: number): number => {
  if (streak >= 5) return 1.2;
  if (streak >= 3) return 1.1;
  return 1;
};

export const submitQuiz = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }

  const quizId = req.params.id;
  const { answers } = req.body as { answers: Array<{ questionId: string; selected: string[]; timeTaken: number }> };

  if (!quizId || !Types.ObjectId.isValid(quizId) || !Array.isArray(answers)) {
    return res.status(400).json({ success: false, error: 'Invalid submission payload' });
  }

  const quiz = await Quiz.findById(quizId).lean();
  if (!quiz || !quiz.isPublished) {
    return res.status(404).json({ success: false, error: 'Quiz not found' });
  }

  const questionDocs = await Quiz.findById(quizId).populate({ path: 'questions', model: 'Question' }).select('questions').lean();
  const questions = (questionDocs as any)?.questions ?? [];

  // Build lookup for correct answers
  const answerLookup = new Map<string, { correct: string[]; points: number }>();
  questions.forEach((q: any) => {
    const correct = (q.options as any[])
      .filter((opt) => opt.isCorrect)
      .map((opt) => opt.text);
    answerLookup.set(q._id.toString(), { correct, points: q.points ?? 10 });
  });

  let baseScore = 0;
  let bonusPoints = 0;
  let maxPossible = 0;
  let longestStreak = 0;
  let currentStreak = 0;

  const scoredAnswers = answers.map((ans) => {
    const lookup = answerLookup.get(ans.questionId);
    const correctAnswers = lookup?.correct ?? [];
    const points = lookup?.points ?? 10;

    const isCorrect =
      correctAnswers.length === ans.selected.length &&
      correctAnswers.every((c) => ans.selected.includes(c));

    if (isCorrect) {
      baseScore += points;
      currentStreak += 1;
    } else {
      currentStreak = 0;
    }
    longestStreak = Math.max(longestStreak, currentStreak);

    const timeBonus = ans.timeTaken < quiz.timeLimit / 2 ? 5 : 0;
    if (isCorrect) {
      bonusPoints += timeBonus;
    }

    maxPossible += points + 5;

    return {
      questionId: ans.questionId,
      selected: ans.selected,
      isCorrect,
      timeTaken: ans.timeTaken,
    };
  });

  const streakMultiplier = getStreakMultiplier(longestStreak);
  const finalScore = Math.round(baseScore * streakMultiplier + bonusPoints);
  const percentage = maxPossible > 0 ? Math.round((finalScore / maxPossible) * 100) : 0;
  const isPassed = percentage >= (quiz.passingScore ?? 70);

  const score = await Score.create({
    user: userId,
    quiz: quiz._id,
    answers: scoredAnswers,
    totalScore: finalScore,
    percentage,
    bonusPoints,
    isPassed,
  });

  const user = await User.findById(userId);
  if (user) {
    const previousQuizzes = user.stats.totalQuizzes;
    user.stats.totalPoints += finalScore;
    user.stats.totalQuizzes += 1;
    user.stats.avgScore =
      (user.stats.avgScore * previousQuizzes + percentage) / user.stats.totalQuizzes;
    user.stats.streak = isPassed ? user.stats.streak + 1 : 0;

    const earned: any[] = [];
    const hasAchievement = (name: string) => user.achievements.some((a) => a.name === name);

    if (previousQuizzes === 0 && !hasAchievement('First Quiz')) {
      earned.push({
        id: 'first-quiz',
        name: 'First Quiz',
        description: 'Completed your first quiz',
        icon: '🎉',
        points: 10,
        earnedAt: new Date(),
      });
    }

    if (percentage === 100 && !hasAchievement('Perfect Score')) {
      earned.push({
        id: 'perfect-score',
        name: 'Perfect Score',
        description: 'Scored 100% on a quiz',
        icon: '🏆',
        points: 25,
        earnedAt: new Date(),
      });
    }

    if (bonusPoints >= 5 && !hasAchievement('Speedster')) {
      earned.push({
        id: 'speedster',
        name: 'Speedster',
        description: 'Answered at least one question quickly',
        icon: '⚡',
        points: 15,
        earnedAt: new Date(),
      });
    }

    if (user.stats.streak >= 5 && !hasAchievement('Streak Master')) {
      earned.push({
        id: 'streak-master',
        name: 'Streak Master',
        description: 'Passed 5 quizzes in a row',
        icon: '🔥',
        points: 20,
        earnedAt: new Date(),
      });
    }

    if (user.stats.totalQuizzes >= 10 && !hasAchievement('Quiz Veteran')) {
      earned.push({
        id: 'quiz-veteran',
        name: 'Quiz Veteran',
        description: 'Completed 10 quizzes',
        icon: '🎓',
        points: 20,
        earnedAt: new Date(),
      });
    }

    if (user.stats.avgScore >= 90 && user.stats.totalQuizzes >= 5 && !hasAchievement('High Achiever')) {
      earned.push({
        id: 'high-achiever',
        name: 'High Achiever',
        description: 'Maintained a 90% average score over at least 5 quizzes',
        icon: '🌟',
        points: 25,
        earnedAt: new Date(),
      });
    }

    if (answers.length >= 15 && !hasAchievement('Marathon Runner')) {
      earned.push({
        id: 'marathon-runner',
        name: 'Marathon Runner',
        description: 'Answered 15 or more questions in a single quiz',
        icon: '🏃‍♂️',
        points: 20,
        earnedAt: new Date(),
      });
    }

    if (!hasAchievement('Quiz Master') && user.stats.totalPoints >= 500) {
      earned.push({
        id: 'quiz-master',
        name: 'Quiz Master',
        description: 'Earned 500 total points',
        icon: '👑',
        points: 30,
        earnedAt: new Date(),
      });
    }

    if (!hasAchievement('Category Champion')) {
      const categoryCountResult = await Score.aggregate([
        { $match: { user: user._id } },
        {
          $lookup: {
            from: 'quizzes',
            localField: 'quiz',
            foreignField: '_id',
            as: 'quiz',
          },
        },
        { $unwind: '$quiz' },
        {
          $group: {
            _id: '$quiz.category',
          },
        },
        { $count: 'count' },
      ]);
      const distinctCategories = categoryCountResult[0]?.count ?? 0;
      if (distinctCategories >= 3) {
        earned.push({
          id: 'category-champion',
          name: 'Category Champion',
          description: 'Completed quizzes in 3 different categories',
          icon: '🏅',
          points: 25,
          earnedAt: new Date(),
        });
      }
    }

    if (earned.length) {
      user.achievements.push(...earned);
    }

    await user.save();
  }

  res.json({ success: true, data: { score } });
});

export const getScore = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  if (!id || !Types.ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, error: 'Invalid score ID' });
  }

  const score = await Score.findById(id)
    .populate('quiz', 'title slug')
    .populate('user', 'username')
    .lean();

  if (!score) {
    return res.status(404).json({ success: false, error: 'Score not found' });
  }

  const questionIds = score.answers.map((answer: any) => answer.questionId);
  const questions = await Question.find({ _id: { $in: questionIds } })
    .select('text')
    .lean();

  const questionMap = new Map<string, string>();
  questions.forEach((q) => {
    questionMap.set(String(q._id), q.text);
  });

  score.answers = score.answers.map((answer: any) => ({
    ...answer,
    questionText: questionMap.get(String(answer.questionId)) || 'Question text unavailable',
  }));

  res.json({ success: true, data: { score } });
});
