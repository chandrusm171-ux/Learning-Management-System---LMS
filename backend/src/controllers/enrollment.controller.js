import Payment from '../models/Payment.model.js';
import Enrollment from '../models/Enrollment.model.js';
import Course from '../models/Course.model.js';
import Lesson from '../models/Lesson.model.js';
import Notification from '../models/Notification.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../middleware/errorHandler.js';
import { successResponse } from '../utils/apiResponse.js';
import { getIO } from '../sockets/index.js';

export const enrollInCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId);
  if (!course) throw new AppError('Course not found', 404);
  if (course.status !== 'published' || !course.isApproved) throw new AppError('Course unavailable', 404);
  if (!course.isFree) throw new AppError('This is a paid course. Please complete payment.', 400);

  const exists = await Enrollment.findOne({ student: req.user._id, course: course._id });
  if (exists) throw new AppError('Already enrolled', 400);

  if(await Payment.exists({student:req.user._id,course:course._id,status:'pending',purchaseKey:{$exists:true}}))throw new AppError('A purchase is pending; reconcile it before enrolling',409);
  const lessons = await Lesson.find({ course: course._id }).select('_id');
  if (!lessons.length) throw new AppError('Course has no lessons yet',400);
  const progress = lessons.map((l) => ({ lesson: l._id, completed: false }));

  const enrollment = await Enrollment.create({
    student: req.user._id,
    course: course._id,
    pricePaid: 0,
    totalLessons: lessons.length,
    progress,
  });

  await Course.findByIdAndUpdate(course._id, { $inc: { enrollmentCount: 1 } });

  // Notify instructor
  const notification = await Notification.create({
    recipient: course.instructor,
    sender: req.user._id,
    type: 'enrollment',
    title: 'New Enrollment',
    message: `${req.user.name} enrolled in "${course.title}"`,
    link: `/instructor/courses/${course._id}/edit`,
  });

  try {
    getIO().to(`user-${course.instructor}`).emit('notification', notification);
  } catch {}

  successResponse(res, { enrollment }, 'Enrolled successfully', 201);
});

export const getMyEnrollments = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ student: req.user._id, status: 'active' })
    .populate({
      path: 'course',
      select: 'title thumbnail instructor rating totalLessons totalDuration slug',
      populate: { path: 'instructor', select: 'name avatar' },
    })
    .sort({ lastAccessedAt: -1 });

  successResponse(res, { enrollments });
});

export const getEnrollmentProgress = asyncHandler(async (req, res) => {
  const enrollment = await Enrollment.findOne({
    student: req.user._id,
    course: req.params.courseId,
    status: 'active',
  }).populate('lastAccessedLesson', 'title section order');

  if (!enrollment) throw new AppError('Not enrolled', 404);
  successResponse(res, { enrollment });
});

export const updateLessonProgress = asyncHandler(async (req, res) => {
  const { lessonId, completed, lastPosition, watchedDuration } = req.body;

  const enrollment = await Enrollment.findOne({
    student: req.user._id,
    course: req.params.courseId,
    status: 'active',
  });
  if (!enrollment) throw new AppError('Not enrolled', 404);

  const progressItem = enrollment.progress.find(
    (p) => p.lesson.toString() === lessonId
  );

  if (!progressItem) throw new AppError('Lesson is not part of enrollment', 400);
  if (completed !== undefined && typeof completed !== 'boolean') throw new AppError('Invalid completion value', 400);
  for (const value of [lastPosition, watchedDuration]) if (value !== undefined && (!Number.isFinite(value) || value < 0)) throw new AppError('Invalid playback position', 400);
  if (progressItem) {
    if (completed !== undefined) progressItem.completed = completed;
    if (completed === false) progressItem.completedAt = undefined;
    if (completed && !progressItem.completedAt) progressItem.completedAt = new Date();
    if (lastPosition !== undefined) progressItem.lastPosition = lastPosition;
    if (watchedDuration !== undefined) progressItem.watchedDuration = watchedDuration;
  }

  enrollment.lastAccessedLesson = lessonId;
  enrollment.lastAccessedAt = new Date();

  const completedCount = enrollment.progress.filter((p) => p.completed).length;
  enrollment.completedLessons = completedCount;
  enrollment.completionPercentage = enrollment.totalLessons > 0
    ? Math.round((completedCount / enrollment.totalLessons) * 100)
    : 0;

  if (enrollment.completedLessons === enrollment.totalLessons && enrollment.totalLessons > 0 && !enrollment.isCompleted) {
    enrollment.isCompleted = true;
    enrollment.completedAt = new Date();
  }

  if (enrollment.completedLessons !== enrollment.totalLessons) {enrollment.isCompleted=false;enrollment.completedAt=undefined;}
  await enrollment.save();
  successResponse(res, { enrollment }, 'Progress updated');
});

export const addNote = asyncHandler(async (req, res) => {
  const { lessonId, content, timestamp } = req.body;
  const enrollment = await Enrollment.findOne({
    student: req.user._id,
    course: req.params.courseId,
    status: 'active',
  });
  if (!enrollment) throw new AppError('Not enrolled', 404);

  if (!enrollment.progress.some(p => String(p.lesson) === lessonId) || typeof content !== 'string' || !content.trim() || content.length > 5000) throw new AppError('Invalid note', 400);
  enrollment.notes.push({ lesson: lessonId, content, timestamp });
  await enrollment.save();
  successResponse(res, { notes: enrollment.notes }, 'Note added');
});

export const deleteNote = asyncHandler(async (req, res) => {
  const enrollment = await Enrollment.findOne({
    student: req.user._id,
    course: req.params.courseId,
    status: 'active',
  });
  if (!enrollment) throw new AppError('Not enrolled', 404);

  enrollment.notes = enrollment.notes.filter(
    (n) => n._id.toString() !== req.params.noteId
  );
  await enrollment.save();
  successResponse(res, null, 'Note deleted');
});