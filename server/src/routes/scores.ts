import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { getScore } from '../controllers/scoreController';

const router = Router();

router.get('/:id', authenticate, getScore);

export default router;
