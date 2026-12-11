import express from "express";
import { protect, restrictTo } from "../middleware/auth.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../middleware/errorHandler.js";
import { successResponse } from "../utils/apiResponse.js";
import Course from "../models/Course.model.js";
import Lesson from "../models/Lesson.model.js";
import Enrollment from "../models/Enrollment.model.js";
import AIUsage from "../models/AIUsage.model.js";
import {
  aiEnabled,
  aiProviderName,
  aiDailyLimit,
  validateAI,
  contextFor,
  generateAI,
} from "../services/ai.js";
const router = express.Router();
router.use(protect, restrictTo("student"));
const dailyLimit = aiDailyLimit;
router.get(
  "/status",
  asyncHandler(async (req, res) => {
    const day = new Date().toISOString().slice(0, 10);
    const usage = aiEnabled()
      ? await AIUsage.findOne({ user: req.user._id, day }).lean()
      : null;
    successResponse(res, {
      enabled: aiEnabled(),
      provider: aiProviderName(),
      remaining: Math.max(0, dailyLimit() - (usage?.count || 0)),
    });
  }),
);
router.get(
  "/recommendations",
  asyncHandler(async (req, res) => {
    const enrollments = await Enrollment.find({ student: req.user._id })
      .select("course")
      .lean();
    const ids = enrollments.map((e) => e.course);
    const categories = await Course.distinct("category", { _id: { $in: ids } });
    let courses = await Course.find({
      _id: { $nin: ids },
      status: "published",
      isApproved: true,
      ...(categories.length ? { category: { $in: categories } } : {}),
    })
      .select("title slug subtitle thumbnail rating price isFree category")
      .populate("category", "name")
      .sort({ rating: -1, enrollmentCount: -1, _id: 1 })
      .limit(6)
      .lean();
    successResponse(res, {
      courses,
      basis: categories.length
        ? "Related to your course categories"
        : "Popular published courses",
    });
  }),
);
router.post(
  "/generate",
  asyncHandler(async (req, res) => {
    const input = validateAI(req.body);
    const enrollment = await Enrollment.findOne({
      student: req.user._id,
      course: input.courseId,
      status: "active",
    })
      .select("progress")
      .lean();
    if (!enrollment) throw new AppError("Active enrollment required", 403);
    if (!aiEnabled())
      return res
        .status(503)
        .json({
          success: false,
          message:
            "AI is not configured. Use course lessons and existing practice assessments.",
        });
    const course = await Course.findById(input.courseId)
      .select("title status isApproved")
      .lean();
    if (!course || course.status !== "published" || !course.isApproved)
      throw new AppError("Course unavailable", 404);
    const lessons = await Lesson.find({
      course: course._id,
      isPublished: true,
      type: { $in: ["article", "video"] },
    })
      .select("title description article")
      .sort({ section: 1, order: 1 })
      .limit(200)
      .lean();
    const context = contextFor(
      lessons,
      input.question,
      new Set(
        (enrollment.progress || [])
          .filter((p) => p.completed)
          .map((p) => String(p.lesson)),
      ),
      input.mode,
    );
    if (!context.length)
      throw new AppError("No published lesson material available", 400);
    const day = new Date().toISOString().slice(0, 10);
    try {
      await AIUsage.updateOne(
        { user: req.user._id, day },
        {
          $setOnInsert: {
            count: 0,
            expiresAt: new Date(Date.now() + 3 * 86400000),
          },
        },
        { upsert: true },
      );
    } catch (e) {
      if (e.code !== 11000) throw e;
    }
    const charge = await AIUsage.findOneAndUpdate(
      { user: req.user._id, day, count: { $lt: dailyLimit() } },
      { $inc: { count: 1 } },
      { new: true },
    );
    if (!charge) throw new AppError("Daily AI request limit reached", 429);
    const answer = await generateAI({
      ...input,
      course: course.title,
      context,
    });
    successResponse(res, {
      answer,
      sources: context.map(({ id, title }) => ({ id, title })),
      remaining: Math.max(0, dailyLimit() - charge.count),
    });
  }),
);
export default router;
