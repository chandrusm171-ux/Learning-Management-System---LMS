import Course from '../models/Course.model.js';
import Section from '../models/Section.model.js';
import Lesson from '../models/Lesson.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from './errorHandler.js';
export const curriculumOwner = kind => asyncHandler(async (req,res,next) => {
 const item = kind === 'course' ? await Course.findById(req.params.courseId) : kind === 'section' ? await Section.findById(req.params.sectionId || req.params.id) : await Lesson.findById(req.params.id);
 if (!item) throw new AppError('Content not found',404);
 const course = kind === 'course' ? item : await Course.findById(item.course);
 if (!course || !['instructor','admin'].includes(req.user.role) || (req.user.role !== 'admin' && String(course.instructor) !== String(req.user._id))) throw new AppError('Not authorized',403);
 next();
});
