import { badRequest } from "../utils/httpError.js";

const isObjectId = (value) =>
  typeof value === "string" && /^[a-f\d]{24}$/i.test(value);

const validate =
  (source) =>
  (...names) =>
  (req, res, next) => {
    for (const name of names) {
      if (!isObjectId(req[source]?.[name])) {
        throw badRequest(`Invalid ${name}`);
      }
    }
    next();
  };

export const validateObjectIdParam = validate("params");
export const validateObjectIdBody = validate("body");
