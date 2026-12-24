import mongoose from "mongoose";
import { afterAll, beforeEach, inject, vi } from "vitest";

process.env.MONGODB_URI = inject("mongoUri");
// Test files run in parallel, so each worker gets its own database.
process.env.MONGODB_DB_NAME = `test_${process.pid}_${Math.random().toString(36).slice(2)}`;

// Test tokens are base64url JSON. Everything after verification is real.
vi.mock("../src/config/firebase.js", () => ({
  firebaseAuth: {
    verifyIdToken: vi.fn(async (token) =>
      JSON.parse(Buffer.from(token, "base64url").toString()),
    ),
    deleteUser: vi.fn(async () => {}),
  },
}));

beforeEach(async () => {
  const { connectDB } = await import("../src/config/database.js");
  await connectDB();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  await Promise.all(
    Object.values(mongoose.models).map((m) => m.deleteMany({})),
  );
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});
