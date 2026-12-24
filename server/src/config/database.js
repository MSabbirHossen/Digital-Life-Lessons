import mongoose from "mongoose";
import { config } from "./config.js";

// Cached on globalThis so warm serverless invocations reuse one connection.
const cache = (globalThis.__mongoose ??= { promise: null });

export const connectDB = () => {
  if (mongoose.connection.readyState === 1) {
    return Promise.resolve(mongoose);
  }

  cache.promise ??= mongoose
    .connect(config.mongodbUri, {
      dbName: config.mongodbDbName,
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 10,
    })
    .finally(() => {
      cache.promise = null;
    });

  return cache.promise;
};
