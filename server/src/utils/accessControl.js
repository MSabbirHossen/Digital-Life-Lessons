import User from "../models/User.js";

export const getDbUserFromRequest = async (req) => {
  if (req.dbUser) return req.dbUser;
  if (!req.user?.uid) return null;
  req.dbUser = await User.findOne({ uid: req.user.uid });
  return req.dbUser;
};

const idOf = (value) => (value?._id ?? value)?.toString();

export const isAdmin = (user) => user?.role === "admin";
export const isStaff = (user) => isAdmin(user) || user?.role === "moderator";

export const isLessonOwner = (lesson, user) =>
  Boolean(lesson && user) && idOf(lesson.userId) === idOf(user);

export const canViewFullLesson = (lesson, user) => {
  if (!lesson) return false;
  if (isStaff(user) || isLessonOwner(lesson, user)) return true;
  if (lesson.visibility === "Private") return false;
  if (lesson.accessLevel === "Premium") return Boolean(user?.isPremium);
  return true;
};
