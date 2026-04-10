import { Router } from 'express';
import { categoryLeaderboard, globalLeaderboard, weeklyLeaderboard } from '../controllers/leaderboardController';

const router = Router();

router.get('/global', globalLeaderboard);
router.get('/weekly', weeklyLeaderboard);
router.get('/category/:slug', categoryLeaderboard);

export default router;
