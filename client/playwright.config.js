import { defineConfig, devices } from "@playwright/test";

const PORT = 4173;

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "on-first-retry",
    // PW_CHANNEL=chrome uses the installed Chrome instead of a download.
    channel: process.env.PW_CHANNEL || undefined,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    {
      command: "node ../server/test/e2e-server.js",
      url: "http://127.0.0.1:5055/api/health",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: `npm run dev -- --host 127.0.0.1 --port ${PORT} --strictPort`,
      url: `http://127.0.0.1:${PORT}`,
      reuseExistingServer: !process.env.CI,
      env: {
        VITE_FIREBASE_API_KEY: "test",
        VITE_FIREBASE_AUTH_DOMAIN: "demo-lessons.firebaseapp.com",
        VITE_FIREBASE_PROJECT_ID: "demo-lessons",
        VITE_FIREBASE_APP_ID: "test",
        VITE_AUTH_EMULATOR_URL: "http://127.0.0.1:9099",
        VITE_API_BASE_URL: "http://127.0.0.1:5055/api",
      },
    },
  ],
});
