import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import {
  createCategory,
  createQuestion,
  createQuiz,
  deleteCategory,
  deleteQuestion,
  deleteQuiz,
  deleteUser,
  getDashboard,
  listCategories,
  listQuestions,
  listQuizzes,
  listUsers,
  updateCategory,
  updateQuestion,
  updateQuiz,
  updateUser,
} from '../controllers/adminController';
import importRoutes from './import';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/dashboard', getDashboard);

router.get('/users', listUsers);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);

router.get('/categories', listCategories);
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

router.get('/quizzes', listQuizzes);
router.post('/quizzes', createQuiz);
router.put('/quizzes/:id', updateQuiz);
router.delete('/quizzes/:id', deleteQuiz);

router.get('/quizzes/:quizId/questions', listQuestions);
router.post('/quizzes/:quizId/questions', createQuestion);
router.put('/questions/:id', updateQuestion);
router.delete('/questions/:id', deleteQuestion);

router.use('/import', importRoutes);

export default router;
