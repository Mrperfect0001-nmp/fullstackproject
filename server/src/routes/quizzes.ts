import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { listFeaturedQuizzes, listQuizzes, getQuizBySlug } from '../controllers/quizController';
import { submitQuiz } from '../controllers/scoreController';

const router = Router();

router.get('/', listQuizzes);
router.get('/featured', listFeaturedQuizzes);
router.get('/:slug', getQuizBySlug);
router.post('/:id/submit', authenticate, submitQuiz);

export default router;
