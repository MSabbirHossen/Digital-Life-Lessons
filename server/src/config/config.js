import dotenv from "dotenv";

dotenv.config({ quiet: true });

const requiredEnvVars = [
  "MONGODB_URI",
  "FIREBASE_PROJECT_ID",
  "FIREBASE_PRIVATE_KEY",
  "FIREBASE_CLIENT_EMAIL",
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
];

const nodeEnv = process.env.NODE_ENV || "development";

if (nodeEnv === "production") requiredEnvVars.push("CLIENT_URL");

const missing = requiredEnvVars.filter((name) => !process.env[name]);
if (missing.length > 0) {
  throw new Error(
    `Missing required environment variables: ${missing.join(", ")}. See server/.env.example.`,
  );
}

// With this set, the Firebase SDK accepts unsigned tokens.
if (nodeEnv === "production" && process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  throw new Error("FIREBASE_AUTH_EMULATOR_HOST must not be set in production.");
}

const clientUrls = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((url) => url.trim().replace(/\/+$/, ""))
  .filter(Boolean);

export const config = {
  port: Number.parseInt(process.env.PORT, 10) || 5000,
  nodeEnv,
  isProduction: nodeEnv === "production",
  // Number of reverse proxies in front of the app. Vercel and Render use one.
  trustProxy: Number.parseInt(process.env.TRUST_PROXY ?? "1", 10) || 0,
  mongodbUri: process.env.MONGODB_URI,
  mongodbDbName: process.env.MONGODB_DB_NAME || "lessonDB",
  clientUrls,
  primaryClientUrl: clientUrls[0],
  // Optional. When unset, nobody is promoted to admin automatically.
  adminEmail: (process.env.ADMIN_EMAIL || "").trim().toLowerCase(),
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID,
    privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  },
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  },
};
