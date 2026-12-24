import axios from "axios";
import { auth } from "../config/firebase";

const configuredUrl =
  import.meta.env.VITE_API_BASE_URL ||
  "https://digital-life-lessons-server.vercel.app/api";
const trimmedUrl = configuredUrl.replace(/\/+$/, "");

const api = axios.create({
  baseURL: trimmedUrl.endsWith("/api") ? trimmedUrl : `${trimmedUrl}/api`,
  timeout: 20_000,
});

// Firebase renews tokens itself, so ask for a fresh one on every request
// instead of storing a copy that expires after an hour.
api.interceptors.request.use(async (config) => {
  await auth.authStateReady();
  const token = await auth.currentUser?.getIdToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(undefined, async (error) => {
  const { config, response } = error;
  if (response?.status === 401 && auth.currentUser && !config.retried) {
    await auth.currentUser.getIdToken(true);
    return api({ ...config, retried: true });
  }
  throw error;
});

/** Turns any failed request into one sentence a person can act on. */
export const errorMessage = (error, fallback = "Something went wrong.") => {
  if (error?.response) return error.response.data?.message || fallback;
  return "We could not reach the server. Check your connection and try again.";
};

export default api;
