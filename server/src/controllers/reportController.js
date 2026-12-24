import Lesson from "../models/Lesson.js";
import LessonReport from "../models/LessonReport.js";
import { canViewFullLesson, isLessonOwner } from "../utils/accessControl.js";
import { HttpError, badRequest, notFound } from "../utils/httpError.js";
import {
  makePagination,
  parsePagination,
  pickFilter,
} from "../utils/queryUtils.js";

export const reportLesson = async (req, res) => {
  const user = req.dbUser;
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson || !canViewFullLesson(lesson, user)) throw notFound("Lesson");
  if (isLessonOwner(lesson, user)) {
    throw badRequest("You cannot report your own lesson.");
  }

  try {
    await LessonReport.create({
      ...req.body,
      lessonId: lesson._id,
      reporterUserId: user._id,
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new HttpError(409, "You have already reported this lesson.");
    }
    throw error;
  }
  res.status(201).json({ success: true });
};

export const getReports = async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const status = pickFilter(req.query, "status", ["Pending", "Reviewed"]);
  const query = status ? { status } : {};

  const [total, reports] = await Promise.all([
    LessonReport.countDocuments(query),
    LessonReport.find(query)
      .populate("lessonId", "title accessLevel visibility")
      .populate("reporterUserId", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
  ]);
  res.json({
    success: true,
    reports,
    pagination: makePagination(total, page, limit),
  });
};

export const resolveReport = async (req, res) => {
  const report = await LessonReport.findByIdAndUpdate(req.params.reportId, {
    status: "Reviewed",
  });
  if (!report) throw notFound("Report");
  res.json({ success: true });
};
