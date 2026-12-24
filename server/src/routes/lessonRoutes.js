import express from "express";
import * as favorites from "../controllers/favoriteController.js";
import * as lessons from "../controllers/lessonController.js";
import * as reports from "../controllers/reportController.js";
import {
  optionalVerifyToken,
  requireAccount,
  requireStaff,
  verifyToken,
} from "../middleware/authMiddleware.js";
import {
  commentLimiter,
  lessonCreationLimiter,
  reportLimiter,
} from "../middleware/rateLimitMiddleware.js";
import {
  validateObjectIdBody,
  validateObjectIdParam,
} from "../middleware/validateObjectId.js";
import {
  validateComment,
  validateLesson,
  validateReport,
} from "../middleware/validationMiddleware.js";

const router = express.Router();
const signedIn = [verifyToken, requireAccount];
const lessonId = validateObjectIdParam("id");

// Browsing
router.get("/public", optionalVerifyToken, lessons.getPublicLessons);
router.get("/featured", optionalVerifyToken, lessons.getFeaturedLessons);
router.get("/top-saved", optionalVerifyToken, lessons.getTopSavedLessons);
router.get("/top-contributors-week", lessons.getTopContributorsOfWeek);

// The signed-in person's own lessons and saves
router.get("/user/my-lessons", signedIn, lessons.getUserLessons);
router.get("/favorites/my-favorites", signedIn, favorites.getUserFavorites);
router.post(
  "/favorites/add",
  signedIn,
  validateObjectIdBody("lessonId"),
  favorites.addFavorite,
);
router.post(
  "/favorites/remove",
  signedIn,
  validateObjectIdBody("lessonId"),
  favorites.removeFavorite,
);

// Moderation (admins and moderators)
const staff = express.Router();
staff.use(verifyToken, requireStaff);
staff.get("/all", lessons.getAllLessons);
staff.patch("/:id/featured", lessonId, lessons.setFeatured);
staff.get("/reports/all", reports.getReports);
staff.post(
  "/reports/:reportId/resolve",
  validateObjectIdParam("reportId"),
  reports.resolveReport,
);
router.use("/admin", staff);

// A single lesson. Keep these last: "/:id" matches anything.
router.post(
  "/",
  signedIn,
  lessonCreationLimiter,
  validateLesson,
  lessons.createLesson,
);
router.get("/:id", lessonId, optionalVerifyToken, lessons.getLessonById);
router.put("/:id", lessonId, signedIn, validateLesson, lessons.updateLesson);
router.delete("/:id", lessonId, signedIn, lessons.deleteLesson);
router.get(
  "/:id/similar",
  lessonId,
  optionalVerifyToken,
  lessons.getSimilarLessons,
);
router.post("/:id/like", lessonId, signedIn, lessons.toggleLike);
router.get("/:id/comments", lessonId, optionalVerifyToken, lessons.getComments);
router.post(
  "/:id/comment",
  lessonId,
  signedIn,
  commentLimiter,
  validateComment,
  lessons.addComment,
);
router.delete(
  "/:id/comment/:commentId",
  validateObjectIdParam("id", "commentId"),
  signedIn,
  lessons.deleteComment,
);
router.post(
  "/:id/report",
  lessonId,
  signedIn,
  reportLimiter,
  validateReport,
  reports.reportLesson,
);

export default router;
