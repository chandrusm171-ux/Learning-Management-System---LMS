import { curriculumOwner } from '../middleware/curriculumAccess.js';
import express from 'express';
import {
  getLessons, getLessonById, createLesson,
  updateLesson, deleteLesson, reorderLessons,
} from '../controllers/lesson.controller.js';
import { protect, optionalAuth } from '../middleware/auth.middleware.js';

const router = express.Router();

router.get('/section/:sectionId', protect, curriculumOwner('section'), getLessons);
router.get('/:id', optionalAuth, getLessonById);
router.post('/section/:sectionId', protect, curriculumOwner('section'), createLesson);
router.patch('/:id', protect, curriculumOwner('lesson'), updateLesson);
router.delete('/:id', protect, curriculumOwner('lesson'), deleteLesson);
router.patch('/section/:sectionId/reorder', protect, curriculumOwner('section'), reorderLessons);

export default router;