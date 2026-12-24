import {
  ACCESS_LEVELS,
  EMOTIONAL_TONES,
  LESSON_CATEGORIES,
} from "../constants.js";
import Favorite from "../models/Favorite.js";
import Lesson from "../models/Lesson.js";
import User from "../models/User.js";
import { COUNTER_UPDATE } from "../services/deletionService.js";
import {
  canViewFullLesson,
  isStaff,
} from "../utils/accessControl.js";
import { forbidden, notFound } from "../utils/httpError.js";
import { presentLessons } from "../utils/presenters.js";
import {
  makePagination,
  parsePagination,
  pickFilter,
} from "../utils/queryUtils.js";

const adjustCounters = (lessonId, userId, amount) =>
  Promise.all([
    Lesson.updateOne(
      { _id: lessonId },
      { $inc: { favoritesCount: amount } },
      COUNTER_UPDATE,
    ),
    User.updateOne({ _id: userId }, { $inc: { lessonsSaved: amount } }),
  ]);

// Saving and unsaving are idempotent: repeating a request is not an error.
export const addFavorite = async (req, res) => {
  const user = req.dbUser;
  const lesson = await Lesson.findById(req.body.lessonId);
  if (!lesson) throw notFound("Lesson");
  if (!canViewFullLesson(lesson, user)) {
    if (lesson.visibility === "Private") throw notFound("Lesson");
    throw forbidden("This lesson is for Premium members.");
  }

  try {
    await Favorite.create({ userId: user._id, lessonId: lesson._id });
    await adjustCounters(lesson._id, user._id, 1);
  } catch (error) {
    if (error.code !== 11000) throw error;
  }
  res.json({ success: true, isFavorited: true });
};

export const removeFavorite = async (req, res) => {
  const { lessonId } = req.body;
  const { deletedCount } = await Favorite.deleteOne({
    userId: req.dbUser._id,
    lessonId,
  });
  if (deletedCount > 0) await adjustCounters(lessonId, req.dbUser._id, -1);
  res.json({ success: true, isFavorited: false });
};

export const getUserFavorites = async (req, res) => {
  const user = req.dbUser;
  const { page, limit, skip } = parsePagination(req.query, {
    limit: 12,
    maxLimit: 24,
  });

  const match = {};
  const category = pickFilter(req.query, "category", LESSON_CATEGORIES);
  const tone = pickFilter(req.query, "tone", EMOTIONAL_TONES);
  const accessLevel = pickFilter(req.query, "accessLevel", ACCESS_LEVELS);
  if (category) match["lesson.category"] = category;
  if (tone) match["lesson.emotionalTone"] = tone;
  if (accessLevel) match["lesson.accessLevel"] = accessLevel;
  if (!isStaff(user)) {
    // An author may have made a saved lesson private since.
    match.$or = [
      { "lesson.visibility": "Public" },
      { "lesson.userId": user._id },
    ];
  }

  const [result] = await Favorite.aggregate([
    { $match: { userId: user._id } },
    { $sort: { createdAt: -1 } },
    {
      $lookup: {
        from: Lesson.collection.name,
        localField: "lessonId",
        foreignField: "_id",
        as: "lesson",
      },
    },
    { $unwind: "$lesson" },
    { $match: match },
    {
      $facet: {
        lessons: [
          { $skip: skip },
          { $limit: limit },
          { $replaceRoot: { newRoot: "$lesson" } },
        ],
        count: [{ $count: "total" }],
      },
    },
  ]);

  await User.populate(result.lessons, {
    path: "userId",
    model: User,
    select: "name photoURL lessonsCreated",
  });

  res.json({
    success: true,
    lessons: await presentLessons(result.lessons, user),
    pagination: makePagination(result.count[0]?.total ?? 0, page, limit),
  });
};
