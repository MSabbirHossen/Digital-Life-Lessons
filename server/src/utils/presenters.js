import Favorite from "../models/Favorite.js";
import { canViewFullLesson } from "./accessControl.js";

const EXCERPT_LENGTH = 320;

/** Author fields that are safe to show to anyone. Never add email here. */
export const PUBLIC_AUTHOR_FIELDS = "name photoURL lessonsCreated";

const excerptOf = (description = "") =>
  description.length > EXCERPT_LENGTH
    ? `${description.slice(0, EXCERPT_LENGTH).trimEnd()}…`
    : description;

/** The account as its owner (or an admin) sees it. */
export const presentAccount = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  photoURL: user.photoURL,
  role: user.role,
  isPremium: user.isPremium,
  specialBadge: user.specialBadge,
  lessonsCreated: user.lessonsCreated,
  lessonsSaved: user.lessonsSaved,
  createdAt: user.createdAt,
});

/**
 * Shapes lessons for the viewer. This is the only place that decides whether
 * premium text leaves the server, so every lesson response must go through it.
 */
export const presentLessons = async (lessons, user, { full = false } = {}) => {
  const ids = lessons.map((lesson) => lesson._id);
  const saved =
    user && ids.length
      ? await Favorite.find({ userId: user._id, lessonId: { $in: ids } })
          .select("lessonId")
          .lean()
      : [];
  const savedIds = new Set(saved.map((item) => item.lessonId.toString()));
  const viewerId = user?._id.toString();

  return lessons.map((lesson) => {
    const plain =
      typeof lesson.toObject === "function" ? lesson.toObject() : lesson;
    const { likes = [], description, __v, ...rest } = plain;
    const isLocked = !canViewFullLesson(plain, user);

    return {
      ...rest,
      description: isLocked
        ? null
        : full
          ? description
          : excerptOf(description),
      isLocked,
      isLiked: Boolean(viewerId) && likes.some((id) => id.equals(viewerId)),
      isFavorited: savedIds.has(plain._id.toString()),
    };
  });
};

export const presentLesson = async (lesson, user) =>
  (await presentLessons([lesson], user, { full: true }))[0];
