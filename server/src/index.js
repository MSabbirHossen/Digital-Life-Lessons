import app from "./app.js";
import { config } from "./config/config.js";
import { connectDB } from "./config/database.js";

// Vercel imports the app and handles listening itself.
export default app;

if (!process.env.VERCEL) {
  const mongoose = await connectDB();
  const server = app.listen(config.port, () => {
    console.log(`API listening on http://localhost:${config.port}/api`);
  });

  const shutdown = () => {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}
