import {
  ACCESS_LEVELS,
  EMOTIONAL_TONES,
  LESSON_CATEGORIES,
  VISIBILITIES,
} from "../constants.js";
import Comment from "../models/Comment.js";
import Lesson from "../models/Lesson.js";
import User from "../models/User.js";
import {
  COUNTER_UPDATE,
  deleteLessonCascade,
} from "../services/deletionService.js";
import {
  canViewFullLesson,
  getDbUserFromRequest,
  isAdmin,
  isLessonOwner,
  isStaff,
} from "../utils/accessControl.js";
import { forbidden, notFound } from "../utils/httpError.js";
import {
  PUBLIC_AUTHOR_FIELDS,
  presentLesson,
  presentLessons,
} from "../utils/presenters.js";
import {
  makePagination,
  parsePagination,
  pickFilter,
  searchPattern,
} from "../utils/queryUtils.js";

const COMMENTS_PER_PAGE = 20;

const SORTS = {
  newest: { createdAt: -1 },
  mostSaved: { favoritesCount: -1, createdAt: -1 },
  mostLiked: { likesCount: -1, createdAt: -1 },
};

const withoutEmpty = (filters) =>
  Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== undefined),
  );

const findLessons = (query) =>
  Lesson.find(query).populate("userId", PUBLIC_AUTHOR_FIELDS).lean();

const loadLesson = async (id) => {
  const lesson = await Lesson.findById(id);
  if (!lesson) throw notFound("Lesson");
  return lesson;
};

/** Loads a lesson the viewer is allowed to read in full, or throws. */
const loadReadableLesson = async (id, user) => {
  const lesson = await loadLesson(id);
  if (!canViewFullLesson(lesson, user)) {
    // Do not reveal that a private lesson exists.
    if (lesson.visibility === "Private") throw notFound("Lesson");
    throw forbidden("This lesson is for Premium members.");
  }
  return lesson;
};

// --- Browsing --------------------------------------------------------------

export const getPublicLessons = async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { limit: 12 });
  const user = await getDbUserFromRequest(req);

  const query = {
    visibility: "Public",
    ...withoutEmpty({
      category: pickFilter(req.query, "category", LESSON_CATEGORIES),
      emotionalTone: pickFilter(req.query, "tone", EMOTIONAL_TONES),
      accessLevel: pickFilter(req.query, "accessLevel", ACCESS_LEVELS),
    }),
  };

  const pattern = searchPattern(req.query.search);
  if (pattern) {
    // Searching premium text would reveal it to people who cannot read it.
    const canSearchAll = user?.isPremium || isStaff(user);
    query.$or = [
      { title: pattern },
      { description: pattern, ...(canSearchAll ? {} : { accessLevel: "Free" }) },
    ];
  }

  const sort = Object.hasOwn(SORTS, req.query.sort ?? "")
    ? SORTS[req.query.sort]
    : SORTS.newest;
  const [total, lessons] = await Promise.all([
    Lesson.countDocuments(query),
    findLessons(query).sort(sort).skip(skip).limit(limit),
  ]);

  res.json({
    success: true,
    lessons: await presentLessons(lessons, user),
    pagination: makePagination(total, page, limit),
  });
};

export const getFeaturedLessons = async (req, res) => {
  const { limit } = parsePagination(req.query, { limit: 6, maxLimit: 12 });
  const [user, lessons] = await Promise.all([
    getDbUserFromRequest(req),
    findLessons({ visibility: "Public", isFeatured: true })
      .sort({ updatedAt: -1 })
      .limit(limit),
  ]);
  res.json({ success: true, lessons: await presentLessons(lessons, user) });
};

export const getTopSavedLessons = async (req, res) => {
  const [user, lessons] = await Promise.all([
    getDbUserFromRequest(req),
    findLessons({ visibility: "Public", favoritesCount: { $gt: 0 } })
      .sort(SORTS.mostSaved)
      .limit(3),
  ]);
  res.json({ success: true, lessons: await presentLessons(lessons, user) });
};

export const getTopContributorsOfWeek = async (req, res) => {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const contributors = await Lesson.aggregate([
    { $match: { visibility: "Public", createdAt: { $gte: since } } },
    {
      $group: {
        _id: "$userId",
        lessonCount: { $sum: 1 },
        saves: { $sum: "$favoritesCount" },
      },
    },
    { $sort: { lessonCount: -1, saves: -1, _id: 1 } },
    { $limit: 3 },
    {
      $lookup: {
        from: User.collection.name,
        localField: "_id",
        foreignField: "_id",
        as: "user",
      },
    },
    { $unwind: "$user" },
    {
      $project: {
        name: "$user.name",
        photoURL: "$user.photoURL",
        lessonCount: 1,
      },
    },
  ]);
  res.json({ success: true, contributors });
};

export const getSimilarLessons = async (req, res) => {
  const user = await getDbUserFromRequest(req);
  const current = await loadLesson(req.params.id);
  if (current.visibility === "Private" && !canViewFullLesson(current, user)) {
    throw notFound("Lesson");
  }

  const lessons = await findLessons({
    visibility: "Public",
    _id: { $ne: current._id },
    $or: [
      { category: current.category },
      { emotionalTone: current.emotionalTone },
    ],
  })
    .sort(SORTS.newest)
    .limit(3);

  res.json({ success: true, lessons: await presentLessons(lessons, user) });
};

export const getLessonById = async (req, res) => {
  const user = await getDbUserFromRequest(req);
  const lesson = await Lesson.findById(req.params.id).populate(
    "userId",
    PUBLIC_AUTHOR_FIELDS,
  );
  const canRead = canViewFullLesson(lesson, user);
  if (!lesson || (lesson.visibility === "Private" && !canRead)) {
    throw notFound("Lesson");
  }

  if (!isLessonOwner(lesson, user)) {
    await Lesson.updateOne(
      { _id: lesson._id },
      { $inc: { views: 1 } },
      COUNTER_UPDATE,
    );
    lesson.views += 1;
  }

  res.json({ success: true, lesson: await presentLesson(lesson, user) });
};

export const getUserLessons = async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { limit: 12 });
  const query = { userId: req.dbUser._id };
  const [total, lessons] = await Promise.all([
    Lesson.countDocuments(query),
    findLessons(query).sort(SORTS.newest).skip(skip).limit(limit),
  ]);
  res.json({
    success: true,
    lessons: await presentLessons(lessons, req.dbUser),
    pagination: makePagination(total, page, limit),
  });
};

// --- Writing ---------------------------------------------------------------

const assertMayUsePremium = (user) => {
  if (!user.isPremium && !isAdmin(user)) {
    throw forbidden("Upgrade to Premium to publish premium lessons.");
  }
};

export const createLesson = async (req, res) => {
  const user = req.dbUser;
  if (req.body.accessLevel === "Premium") assertMayUsePremium(user);

  const lesson = await Lesson.create({ ...req.body, userId: user._id });
  await User.updateOne({ _id: user._id }, { $inc: { lessonsCreated: 1 } });
  await lesson.populate("userId", PUBLIC_AUTHOR_FIELDS);

  res
    .status(201)
    .json({ success: true, lesson: await presentLesson(lesson, user) });
};

export const updateLesson = async (req, res) => {
  const user = req.dbUser;
  const lesson = await loadLesson(req.params.id);
  if (!isLessonOwner(lesson, user) && !isAdmin(user)) {
    throw forbidden("You can only edit your own lessons.");
  }
  if (req.body.accessLevel === "Premium" && lesson.accessLevel !== "Premium") {
    assertMayUsePremium(user);
  }

  lesson.set(req.body);
  await lesson.save();
  await lesson.populate("userId", PUBLIC_AUTHOR_FIELDS);
  res.json({ success: true, lesson: await presentLesson(lesson, user) });
};

export const deleteLesson = async (req, res) => {
  const lesson = await loadLesson(req.params.id);
  if (!isLessonOwner(lesson, req.dbUser) && !isStaff(req.dbUser)) {
    throw forbidden("You can only delete your own lessons.");
  }
  await deleteLessonCascade(lesson);
  res.json({ success: true });
};

export const toggleLike = async (req, res) => {
  const user = req.dbUser;
  const lesson = await loadReadableLesson(req.params.id, user);

  // Each update only matches when it changes something, so the counter stays
  // correct when the same person clicks twice at once.
  const removed = await Lesson.updateOne(
    { _id: lesson._id, likes: user._id },
    { $pull: { likes: user._id }, $inc: { likesCount: -1 } },
    COUNTER_UPDATE,
  );
  if (removed.modifiedCount === 0) {
    await Lesson.updateOne(
      { _id: lesson._id, likes: { $ne: user._id } },
      { $push: { likes: user._id }, $inc: { likesCount: 1 } },
      COUNTER_UPDATE,
    );
  }

  const updated = await Lesson.findById(lesson._id).select("likesCount").lean();
  res.json({
    success: true,
    isLiked: removed.modifiedCount === 0,
    likesCount: updated?.likesCount ?? 0,
  });
};

// --- Comments --------------------------------------------------------------

export const getComments = async (req, res) => {
  const user = await getDbUserFromRequest(req);
  const lesson = await loadReadableLesson(req.params.id, user);
  const { page, limit, skip } = parsePagination(req.query, {
    limit: COMMENTS_PER_PAGE,
  });

  const query = { lessonId: lesson._id };
  const [total, comments] = await Promise.all([
    Comment.countDocuments(query),
    Comment.find(query)
      .populate("userId", "name photoURL")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
  ]);
  res.json({
    success: true,
    comments,
    pagination: makePagination(total, page, limit),
  });
};

export const addComment = async (req, res) => {
  const lesson = await loadReadableLesson(req.params.id, req.dbUser);
  const comment = await Comment.create({
    lessonId: lesson._id,
    userId: req.dbUser._id,
    comment: req.body.comment,
  });
  await comment.populate("userId", "name photoURL");
  res.status(201).json({ success: true, comment });
};

export const deleteComment = async (req, res) => {
  const comment = await Comment.findOne({
    _id: req.params.commentId,
    lessonId: req.params.id,
  });
  if (!comment) throw notFound("Comment");
  if (!comment.userId.equals(req.dbUser._id) && !isStaff(req.dbUser)) {
    throw forbidden("You can only delete your own comments.");
  }
  await comment.deleteOne();
  res.json({ success: true });
};

// --- Moderation ------------------------------------------------------------

export const getAllLessons = async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const featured = pickFilter(req.query, "featured", ["true", "false"]);
  const query = withoutEmpty({
    visibility: pickFilter(req.query, "visibility", VISIBILITIES),
    accessLevel: pickFilter(req.query, "accessLevel", ACCESS_LEVELS),
    isFeatured: featured && featured === "true",
    title: searchPattern(req.query.search) ?? undefined,
  });

  const [total, lessons] = await Promise.all([
    Lesson.countDocuments(query),
    findLessons(query).sort(SORTS.newest).skip(skip).limit(limit),
  ]);
  res.json({
    success: true,
    lessons: await presentLessons(lessons, req.dbUser),
    pagination: makePagination(total, page, limit),
  });
};

export const setFeatured = async (req, res) => {
  const lesson = await loadLesson(req.params.id);
  lesson.isFeatured = req.body?.isFeatured === true;
  await lesson.save();
  res.json({ success: true, isFeatured: lesson.isFeatured });
};
