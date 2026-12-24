import { badRequest } from "./httpError.js";

export const escapeRegex = (value = "") =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Case-insensitive "contains" matcher, or null when there is no search text. */
export const searchPattern = (value) => {
  const search = typeof value === "string" ? value.trim().slice(0, 80) : "";
  return search ? { $regex: escapeRegex(search), $options: "i" } : null;
};

/**
 * Reads an optional filter from the query string. Only listed values pass, so
 * objects such as `?category[$ne]=x` can never reach MongoDB.
 */
export const pickFilter = (query, name, allowed) => {
  const value = query[name];
  if (value === undefined || value === "") return undefined;
  if (!allowed.includes(value)) throw badRequest(`Invalid ${name} filter`);
  return value;
};

export const parsePagination = (query, { limit = 10, maxLimit = 50 } = {}) => {
  const page = Math.min(Math.max(Number.parseInt(query.page, 10) || 1, 1), 1e5);
  const size = Math.min(
    Math.max(Number.parseInt(query.limit, 10) || limit, 1),
    maxLimit,
  );
  return { page, limit: size, skip: (page - 1) * size };
};

export const makePagination = (total, page, limit) => ({
  total,
  page,
  limit,
  pages: Math.ceil(total / limit),
});
