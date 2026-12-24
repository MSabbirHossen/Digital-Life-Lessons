import express from "express";
import * as auth from "../controllers/authController.js";
import {
  optionalVerifyToken,
  requireAccount,
  requireAdmin,
  verifyToken,
} from "../middleware/authMiddleware.js";
import { syncLimiter } from "../middleware/rateLimitMiddleware.js";
import {
  validateObjectIdBody,
  validateObjectIdParam,
} from "../middleware/validateObjectId.js";
import { validateProfile } from "../middleware/validationMiddleware.js";

const router = express.Router();

router.post("/register", verifyToken, syncLimiter, auth.syncAccount);
router.get("/me", verifyToken, requireAccount, auth.getCurrentUser);
router.delete("/me", verifyToken, requireAccount, auth.deleteOwnAccount);
router.put(
  "/profile",
  verifyToken,
  requireAccount,
  validateProfile,
  auth.updateProfile,
);
router.get(
  "/profile/:id",
  validateObjectIdParam("id"),
  optionalVerifyToken,
  auth.getPublicProfile,
);

const admin = express.Router();
admin.use(verifyToken, requireAdmin);
admin.get("/users", auth.getAllUsers);
admin.get("/analytics", auth.getAdminAnalytics);
admin.post("/assign-role", validateObjectIdBody("userId"), auth.assignRole);
admin.post("/toggle-premium", validateObjectIdBody("userId"), auth.setPremium);
admin.post("/set-badge", validateObjectIdBody("userId"), auth.setSpecialBadge);
admin.post("/delete-user", validateObjectIdBody("userId"), auth.deleteUser);
router.use("/admin", admin);

export default router;
