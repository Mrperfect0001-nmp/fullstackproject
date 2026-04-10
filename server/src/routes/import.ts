import { Router } from 'express';
import { previewImport, saveImport, generateQuiz } from '../controllers/importController';

const router = Router();

// All routes are already authenticated and authorized by admin router
router.post('/preview', previewImport);
router.post('/save', saveImport);
router.post('/generate-quiz', generateQuiz);

export default router;
