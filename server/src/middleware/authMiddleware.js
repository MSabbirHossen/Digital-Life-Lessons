import { firebaseAuth } from "../config/firebase.js";
import { getDbUserFromRequest } from "../utils/accessControl.js";
import { HttpError, forbidden } from "../utils/httpError.js";

const readToken = (req) =>
  /^Bearer\s+(\S+)$/i.exec(req.headers.authorization || "")?.[1];

export const verifyToken = async (req, res, next) => {
  const token = readToken(req);
  if (!token) throw new HttpError(401, "Sign in to continue.");

  try {
    req.user = await firebaseAuth.verifyIdToken(token);
  } catch {
    throw new HttpError(401, "Your session has expired. Sign in again.");
  }
  next();
};

// Public routes stay public: a stale token is treated as "signed out".
export const optionalVerifyToken = async (req, res, next) => {
  const token = readToken(req);
  if (token) {
    req.user = await firebaseAuth.verifyIdToken(token).catch(() => undefined);
  }
  next();
};

// Loads the account behind the token, for routes that act on its behalf.
export const requireAccount = async (req, res, next) => {
  const user = await getDbUserFromRequest(req);
  if (!user) throw new HttpError(404, "Account not found. Sign in again.");
  next();
};

const requireRole =
  (...roles) =>
  async (req, res, next) => {
    const user = await getDbUserFromRequest(req);
    if (!roles.includes(user?.role)) {
      throw forbidden("You do not have permission to do that.");
    }
    next();
  };

export const requireAdmin = requireRole("admin");
export const requireStaff = requireRole("admin", "moderator");
