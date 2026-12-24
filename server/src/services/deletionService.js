import { firebaseAuth } from "../config/firebase.js";
import Comment from "../models/Comment.js";
import Favorite from "../models/Favorite.js";
import Lesson from "../models/Lesson.js";
import LessonReport from "../models/LessonReport.js";
import User from "../models/User.js";

// Counters are bookkeeping; they must not change a lesson's "updated" date.
export const COUNTER_UPDATE = { timestamps: false };

/** Lowers `lessonsSaved` by the right amount for everyone who saved these. */
const releaseSaves = async (lessonIds) => {
  const savers = await Favorite.aggregate([
    { $match: { lessonId: { $in: lessonIds } } },
    { $group: { _id: "$userId", count: { $sum: 1 } } },
  ]);
  if (savers.length === 0) return;
  await User.bulkWrite(
    savers.map(({ _id, count }) => ({
      updateOne: {
        filter: { _id },
        update: { $inc: { lessonsSaved: -count } },
      },
    })),
  );
};

export const deleteLessonCascade = async (lesson) => {
  const { deletedCount } = await Lesson.deleteOne({ _id: lesson._id });
  if (deletedCount === 0) return;

  await releaseSaves([lesson._id]);
  await Promise.all([
    Comment.deleteMany({ lessonId: lesson._id }),
    Favorite.deleteMany({ lessonId: lesson._id }),
    LessonReport.deleteMany({ lessonId: lesson._id }),
    User.updateOne({ _id: lesson.userId }, { $inc: { lessonsCreated: -1 } }),
  ]);
};

/**
 * Removes the sign-in first. If that fails nothing else is touched, so an
 * account can never come back to life with its data already gone.
 */
export const deleteUserCascade = async (user) => {
  await firebaseAuth.deleteUser(user.uid).catch((error) => {
    if (error.code !== "auth/user-not-found") throw error;
  });

  const lessonIds = await Lesson.find({ userId: user._id }).distinct("_id");
  const savedLessonIds = await Favorite.find({ userId: user._id }).distinct(
    "lessonId",
  );

  await releaseSaves(lessonIds);
  await Promise.all([
    Lesson.updateMany(
      { _id: { $in: savedLessonIds } },
      { $inc: { favoritesCount: -1 } },
      COUNTER_UPDATE,
    ),
    Lesson.updateMany(
      { likes: user._id },
      { $pull: { likes: user._id }, $inc: { likesCount: -1 } },
      COUNTER_UPDATE,
    ),
  ]);
  await Promise.all([
    Lesson.deleteMany({ userId: user._id }),
    Comment.deleteMany({
      $or: [{ userId: user._id }, { lessonId: { $in: lessonIds } }],
    }),
    Favorite.deleteMany({
      $or: [{ userId: user._id }, { lessonId: { $in: lessonIds } }],
    }),
    LessonReport.deleteMany({
      $or: [{ reporterUserId: user._id }, { lessonId: { $in: lessonIds } }],
    }),
  ]);
  await User.deleteOne({ _id: user._id });
};
