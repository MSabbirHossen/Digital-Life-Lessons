import { config } from "../config/config.js";
import { ROLES } from "../constants.js";
import { isHttpsUrl } from "../middleware/validationMiddleware.js";
import Lesson from "../models/Lesson.js";
import LessonReport from "../models/LessonReport.js";
import User from "../models/User.js";
import { deleteUserCascade } from "../services/deletionService.js";
import { getDbUserFromRequest } from "../utils/accessControl.js";
import { HttpError, badRequest, notFound } from "../utils/httpError.js";
import {
  PUBLIC_AUTHOR_FIELDS,
  presentAccount,
  presentLessons,
} from "../utils/presenters.js";
import {
  makePagination,
  parsePagination,
  searchPattern,
} from "../utils/queryUtils.js";

const cleanName = (...candidates) =>
  candidates
    .map((name) => (typeof name === "string" ? name.trim().slice(0, 100) : ""))
    .find((name) => name.length >= 2);

const findOrCreateAccount = async (token, body) => {
  const existing = await User.findOne({ uid: token.uid });
  if (existing) return { user: existing, created: false };

  const photoURL = [body.photoURL, token.picture].find(
    (url) => typeof url === "string" && isHttpsUrl(url),
  );

  try {
    const user = await User.create({
      uid: token.uid,
      email: token.email,
      name: cleanName(body.name, token.name, token.email.split("@")[0]) || "Member",
      photoURL: photoURL || "",
    });
    return { user, created: true };
  } catch (error) {
    if (error.code !== 11000) throw error;

    // Either a parallel request just created this account...
    const raced = await User.findOne({ uid: token.uid });
    if (raced) return { user: raced, created: false };

    // ...or the email belongs to an older sign-in. Only its proven owner may
    // take the account over.
    if (!token.email_verified) {
      throw new HttpError(
        409,
        "An account with this email already exists. Verify your email to continue.",
      );
    }
    const relinked = await User.findOneAndUpdate(
      { email: token.email.toLowerCase() },
      { uid: token.uid },
      { returnDocument: "after" },
    );
    return { user: relinked, created: false };
  }
};

/**
 * Called after every sign-in. The profile stored here is the source of truth,
 * so an existing name or photo is never overwritten.
 */
export const syncAccount = async (req, res) => {
  const token = req.user;
  if (!token.email) throw badRequest("Your sign-in has no email address.");

  const { user, created } = await findOrCreateAccount(token, req.body ?? {});

  const isBootstrapAdmin =
    config.adminEmail &&
    token.email_verified === true &&
    token.email.toLowerCase() === config.adminEmail;
  if (isBootstrapAdmin && user.role !== "admin") {
    user.role = "admin";
    await user.save();
  }

  res
    .status(created ? 201 : 200)
    .json({ success: true, user: presentAccount(user) });
};

export const getCurrentUser = (req, res) => {
  res.json({ success: true, user: presentAccount(req.dbUser) });
};

export const updateProfile = async (req, res) => {
  req.dbUser.set(req.body);
  await req.dbUser.save();
  res.json({ success: true, user: presentAccount(req.dbUser) });
};

const assertNotLastAdmin = async (user) => {
  if (user.role !== "admin") return;
  if ((await User.countDocuments({ role: "admin" })) <= 1) {
    throw badRequest("Make someone else an admin first.");
  }
};

export const deleteOwnAccount = async (req, res) => {
  await assertNotLastAdmin(req.dbUser);
  await deleteUserCascade(req.dbUser);
  res.json({ success: true });
};

export const getPublicProfile = async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, {
    limit: 9,
    maxLimit: 24,
  });
  const sort =
    req.query.sort === "popular"
      ? { favoritesCount: -1, createdAt: -1 }
      : { createdAt: -1 };

  const [viewer, author] = await Promise.all([
    getDbUserFromRequest(req),
    User.findById(req.params.id)
      .select("name photoURL createdAt isPremium specialBadge")
      .lean(),
  ]);
  if (!author) throw notFound("Author");

  const query = { userId: author._id, visibility: "Public" };
  const [lessons, [totals]] = await Promise.all([
    Lesson.find(query)
      .populate("userId", PUBLIC_AUTHOR_FIELDS)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Lesson.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          publicLessons: { $sum: 1 },
          likes: { $sum: "$likesCount" },
          favorites: { $sum: "$favoritesCount" },
          views: { $sum: "$views" },
        },
      },
      { $project: { _id: 0 } },
    ]),
  ]);

  const stats = totals ?? { publicLessons: 0, likes: 0, favorites: 0, views: 0 };
  res.json({
    success: true,
    user: author,
    lessons: await presentLessons(lessons, viewer),
    stats,
    pagination: makePagination(stats.publicLessons, page, limit),
  });
};

// --- Admin -----------------------------------------------------------------

const loadTarget = async (req) => {
  const target = await User.findById(req.body.userId);
  if (!target) throw notFound("User");
  return target;
};

const audit = (req, action, target, detail = {}) => {
  console.info(
    JSON.stringify({
      level: "audit",
      action,
      actor: req.dbUser._id,
      target: target._id,
      ...detail,
    }),
  );
};

export const assignRole = async (req, res) => {
  const { role } = req.body;
  if (!ROLES.includes(role)) throw badRequest("Invalid role");

  const target = await loadTarget(req);
  if (target._id.equals(req.dbUser._id)) {
    throw badRequest("You cannot change your own role.");
  }
  target.role = role;
  await target.save();
  audit(req, "assign-role", target, { role });
  res.json({ success: true, user: presentAccount(target) });
};

const setFlag = (field) => async (req, res) => {
  const value = req.body[field];
  if (typeof value !== "boolean") throw badRequest(`Invalid ${field}`);

  const target = await loadTarget(req);
  target[field] = value;
  await target.save();
  audit(req, `set-${field}`, target, { value });
  res.json({ success: true, user: presentAccount(target) });
};

export const setPremium = setFlag("isPremium");
export const setSpecialBadge = setFlag("specialBadge");

export const deleteUser = async (req, res) => {
  const target = await loadTarget(req);
  if (target._id.equals(req.dbUser._id)) {
    throw badRequest("Delete your own account from your profile page.");
  }
  await deleteUserCascade(target);
  audit(req, "delete-user", target);
  res.json({ success: true });
};

export const getAllUsers = async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const pattern = searchPattern(req.query.search);
  const query = pattern ? { $or: [{ name: pattern }, { email: pattern }] } : {};

  const [total, users] = await Promise.all([
    User.countDocuments(query),
    User.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
  ]);

  res.json({
    success: true,
    users: users.map(presentAccount),
    pagination: makePagination(total, page, limit),
  });
};

const dailyCounts = (Model, since) =>
  Model.aggregate([
    { $match: { createdAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

export const getAdminAnalytics = async (req, res) => {
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - 29);

  const [
    totalUsers,
    premiumUsers,
    totalLessons,
    publicLessons,
    pendingReports,
    contributors,
    newLessons,
    topCategories,
    userGrowth,
    lessonGrowth,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isPremium: true }),
    Lesson.countDocuments(),
    Lesson.countDocuments({ visibility: "Public" }),
    LessonReport.countDocuments({ status: "Pending" }),
    Lesson.distinct("userId", { createdAt: { $gte: since } }),
    Lesson.countDocuments({ createdAt: { $gte: since } }),
    Lesson.aggregate([
      { $match: { visibility: "Public" } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
    ]),
    dailyCounts(User, since),
    dailyCounts(Lesson, since),
  ]);

  res.json({
    success: true,
    analytics: {
      since,
      totalUsers,
      premiumUsers,
      totalLessons,
      publicLessons,
      privateLessons: totalLessons - publicLessons,
      pendingReports,
      activeContributors: contributors.length,
      newLessons,
      topCategories,
      userGrowth,
      lessonGrowth,
    },
  });
};
