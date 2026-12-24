import express from "express";
import * as payments from "../controllers/stripeController.js";
import { requireAccount, verifyToken } from "../middleware/authMiddleware.js";
import { checkoutLimiter } from "../middleware/rateLimitMiddleware.js";

const router = express.Router();
const signedIn = [verifyToken, requireAccount];

router.post(
  "/create-checkout-session",
  signedIn,
  checkoutLimiter,
  payments.createCheckoutSession,
);
router.post(
  "/verify-payment",
  signedIn,
  checkoutLimiter,
  payments.verifyPayment,
);
router.get("/payment-status", signedIn, payments.getPaymentStatus);

export default router;
