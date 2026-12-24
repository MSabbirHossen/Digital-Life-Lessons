import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.js"],
    globalSetup: ["test/globalSetup.js"],
    setupFiles: ["test/setup.js"],
    env: {
      NODE_ENV: "test",
      FIREBASE_PROJECT_ID: "test",
      FIREBASE_PRIVATE_KEY: "test",
      FIREBASE_CLIENT_EMAIL: "test@example.com",
      STRIPE_SECRET_KEY: "sk_test_placeholder",
      STRIPE_WEBHOOK_SECRET: "whsec_test",
      ADMIN_EMAIL: "owner@example.com",
    },
  },
});
