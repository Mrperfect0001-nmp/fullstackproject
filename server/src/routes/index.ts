import { Router } from 'express';
import authRoutes from './auth';
import categoryRoutes from './categories';
import quizRoutes from './quizzes';
import leaderboardRoutes from './leaderboard';
import userRoutes from './users';
import adminRoutes from './admin';
import scoresRoutes from './scores';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok' } });
});

router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/quizzes', quizRoutes);
router.use('/leaderboard', leaderboardRoutes);
router.use('/users', userRoutes);
router.use('/admin', adminRoutes);
router.use('/scores', scoresRoutes);

export default router;
