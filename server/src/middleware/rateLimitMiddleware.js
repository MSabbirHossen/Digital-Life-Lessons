import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import RateLimit from "../models/RateLimit.js";

const MINUTE = 60 * 1000;

/**
 * Fixed-window store backed by MongoDB. Serverless instances do not share
 * memory, so limits that protect writes must live in the database.
 */
class MongoStore {
  constructor(prefix) {
    this.prefix = prefix;
  }

  init({ windowMs }) {
    this.windowMs = windowMs;
  }

  id(key) {
    return `${this.prefix}:${Math.floor(Date.now() / this.windowMs)}:${key}`;
  }

  async increment(key) {
    const resetTime = new Date(
      (Math.floor(Date.now() / this.windowMs) + 1) * this.windowMs,
    );
    const update = () =>
      RateLimit.findOneAndUpdate(
        { _id: this.id(key) },
        { $inc: { hits: 1 }, $setOnInsert: { expiresAt: resetTime } },
        { upsert: true, returnDocument: "after" },
      ).lean();

    // Two first requests can race on the upsert; the loser simply retries.
    const doc = await update().catch((error) => {
      if (error.code === 11000) return update();
      throw error;
    });
    return { totalHits: doc.hits, resetTime };
  }

  async decrement(key) {
    await RateLimit.updateOne({ _id: this.id(key) }, { $inc: { hits: -1 } });
  }

  async resetKey(key) {
    await RateLimit.deleteOne({ _id: this.id(key) });
  }
}

const base = {
  standardHeaders: "draft-7",
  legacyHeaders: false,
  // If the limiter's own storage fails, let the request through.
  passOnStoreError: true,
};

const byUser = (req) => req.user?.uid || ipKeyGenerator(req.ip);

const userLimiter = (prefix, windowMs, limit, message) =>
  rateLimit({
    ...base,
    windowMs,
    limit,
    keyGenerator: byUser,
    store: new MongoStore(prefix),
    message: { success: false, message },
  });

// Broad per-IP guard against floods. In-memory is enough for this one.
export const generalLimiter = rateLimit({
  ...base,
  windowMs: 15 * MINUTE,
  limit: 600,
  message: {
    success: false,
    message: "Too many requests. Wait a few minutes and try again.",
  },
});

export const syncLimiter = userLimiter(
  "sync",
  15 * MINUTE,
  120,
  "Too many sign-in attempts. Wait a few minutes and try again.",
);

export const lessonCreationLimiter = userLimiter(
  "lesson",
  60 * MINUTE,
  20,
  "You have published 20 lessons this hour. Try again a little later.",
);

export const commentLimiter = userLimiter(
  "comment",
  MINUTE,
  10,
  "You are commenting very quickly. Wait a minute and try again.",
);

export const reportLimiter = userLimiter(
  "report",
  24 * 60 * MINUTE,
  10,
  "You have reached today's limit for reports.",
);

export const checkoutLimiter = userLimiter(
  "checkout",
  15 * MINUTE,
  20,
  "Too many payment attempts. Wait a few minutes and try again.",
);
