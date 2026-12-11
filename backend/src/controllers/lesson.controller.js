import Lesson from '../models/Lesson.model.js';
import Section from '../models/Section.model.js';
import Course from '../models/Course.model.js';
import Enrollment from '../models/Enrollment.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../middleware/errorHandler.js';
import { successResponse } from '../utils/apiResponse.js';

export const getLessons = asyncHandler(async (req, res) => {
  const lessons = await Lesson.find({ section: req.params.sectionId }).sort('order');
  successResponse(res, { lessons });
});

export const getLessonById = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id).populate('course', 'instructor status isApproved isFree');
  if (!lesson) throw new AppError('Lesson not found', 404);

  if(!lesson.course)throw new AppError('Course unavailable',404);
  const owner = req.user && (req.user.role === 'admin' || String(lesson.course.instructor) === String(req.user._id));
  if (!owner && (!lesson.course.isFree&&!lesson.isPublished))throw new AppError('Lesson unavailable',404);
  if (!owner && (lesson.course.status !== 'published' || !lesson.course.isApproved)) throw new AppError('Lesson unavailable', 404);
  // Check access
  if (!lesson.isFreePreview) {
    if (!req.user) throw new AppError('Login required', 401);
    const enrollment = await Enrollment.findOne({
      student: req.user._id,
      course: lesson.course._id,
      status: 'active',
    });
    const isInstructor = lesson.course.instructor.toString() === req.user._id.toString();
    if (!enrollment && !isInstructor && req.user.role !== 'admin')
      throw new AppError('Enroll to access this lesson', 403);
  }

  await Lesson.findByIdAndUpdate(req.params.id, { $inc: { viewCount: 1 } });
  successResponse(res, { lesson });
});

export const createLesson = asyncHandler(async (req, res) => {
  const section = await Section.findById(req.params.sectionId);
  if (!section) throw new AppError('Section not found', 404);

  const count = await Lesson.countDocuments({ section: section._id });
  const lesson = await Lesson.create({
    ...req.body,
    course: section.course,
    section: section._id,
    order: count,
  });

  await Course.findByIdAndUpdate(section.course, { $inc: { totalLessons: 1 } });
  await Section.findByIdAndUpdate(section._id, { $inc: { lessonCount: 1 } });

  successResponse(res, { lesson }, 'Lesson created', 201);
});

export const updateLesson = asyncHandler(async (req, res) => {
  const current=await Lesson.findById(req.params.id);
  if(!current)throw new AppError('Lesson not found',404);
  const candidate={...current.toObject(),...req.body};
  if(candidate.isPublished && (typeof candidate.title!=='string'||!candidate.title.trim()||(candidate.type==='article'&&(typeof candidate.article!=='string'||!candidate.article.trim()))||(candidate.type==='video'&&(typeof candidate.videoUrl!=='string'||!/^https:\/\//.test(candidate.videoUrl)))))throw new AppError('Published lessons need a title and article content or HTTPS video URL',400);
  const lesson = await Lesson.findByIdAndUpdate(req.params.id, Object.fromEntries(Object.entries(req.body).filter(([key]) => ['title', 'description', 'order', 'isPublished', 'isFreePreview', 'type', 'videoUrl', 'videoPublicId', 'videoDuration', 'videoThumbnail', 'article', 'resources'].includes(key))), { new: true, runValidators: true });
  if (!lesson) throw new AppError('Lesson not found', 404);
  successResponse(res, { lesson }, 'Lesson updated');
});

export const deleteLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findByIdAndDelete(req.params.id);
  if (!lesson) throw new AppError('Lesson not found', 404);
  await Course.findByIdAndUpdate(lesson.course, { $inc: { totalLessons: -1 } });
  await Section.findByIdAndUpdate(lesson.section, { $inc: { lessonCount: -1 } });
  successResponse(res, null, 'Lesson deleted');
});

export const reorderLessons = asyncHandler(async (req, res) => {
  const { lessons } = req.body;
  await Promise.all(
    lessons.map(({ id, order }) => Lesson.findOneAndUpdate({ _id: id, section: req.params.sectionId }, { order }))
  );
  successResponse(res, null, 'Lessons reordered');
});