import compression from "compression";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { config } from "./config/config.js";
import { connectDB } from "./config/database.js";
import { handleStripeWebhook } from "./controllers/stripeController.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { generalLimiter } from "./middleware/rateLimitMiddleware.js";
import authRoutes from "./routes/authRoutes.js";
import lessonRoutes from "./routes/lessonRoutes.js";
import stripeRoutes from "./routes/stripeRoutes.js";

const app = express();
app.set("trust proxy", config.trustProxy);
app.disable("x-powered-by");

const isLocalhost = (origin) =>
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(compression());

if (config.nodeEnv !== "test") {
  app.use((req, res, next) => {
    const start = Date.now();
    res.on("finish", () => {
      console.info(
        `${req.method} ${req.originalUrl.split("?")[0]} ${res.statusCode} ${Date.now() - start}ms`,
      );
    });
    next();
  });
}

// Tokens travel in the Authorization header, so cookies are never needed.
app.use(
  cors({
    origin: (origin, callback) =>
      callback(
        null,
        !origin ||
          config.clientUrls.includes(origin) ||
          (!config.isProduction && isLocalhost(origin)),
      ),
    maxAge: 600,
  }),
);

const withDatabase = async (req, res, next) => {
  await connectDB();
  next();
};

// Stripe signs the raw bytes, so this must run before JSON parsing. It is also
// exempt from rate limiting because every event arrives from Stripe's IPs.
app.post(
  "/api/stripe/webhook",
  express.raw({ type: "application/json", limit: "1mb" }),
  withDatabase,
  handleStripeWebhook,
);

app.get(["/", "/api", "/api/health"], (req, res) => {
  res.json({ success: true, message: "Digital Life Lessons API is running" });
});

// Fails when the database is unreachable. Point uptime monitoring here.
app.get("/api/health/ready", async (req, res) => {
  const mongoose = await connectDB();
  await mongoose.connection.db.admin().ping();
  res.json({ success: true, database: "connected" });
});

app.use(generalLimiter);
app.use(express.json({ limit: "100kb" }));

app.use("/api", withDatabase);
app.use("/api/auth", authRoutes);
app.use("/api/lessons", lessonRoutes);
app.use("/api/stripe", stripeRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});
app.use(errorHandler);

export default app;
