import validator from "validator";
import {
  ACCESS_LEVELS,
  EMOTIONAL_TONES,
  LESSON_CATEGORIES,
  REPORT_REASONS,
  VISIBILITIES,
} from "../constants.js";
import { badRequest } from "../utils/httpError.js";

const text = (value) => (typeof value === "string" ? value.trim() : "");

export const isHttpsUrl = (value) =>
  value.length <= 2048 &&
  validator.isURL(value, { protocols: ["https"], require_protocol: true });

/**
 * Each parser returns only known fields, so controllers never see raw input.
 */
const parseLesson = (body) => {
  const errors = {};
  const data = {
    title: text(body.title),
    description: text(body.description),
    category: body.category,
    emotionalTone: body.emotionalTone,
    imageURL: text(body.imageURL) || null,
    visibility: body.visibility ?? "Public",
    accessLevel: body.accessLevel ?? "Free",
  };

  if (data.title.length < 3 || data.title.length > 200)
    errors.title = "Use between 3 and 200 characters.";
  if (data.description.length < 10 || data.description.length > 5000)
    errors.description = "Use between 10 and 5,000 characters.";
  if (!LESSON_CATEGORIES.includes(data.category))
    errors.category = "Choose a category.";
  if (!EMOTIONAL_TONES.includes(data.emotionalTone))
    errors.emotionalTone = "Choose a tone.";
  if (data.imageURL && !isHttpsUrl(data.imageURL))
    errors.imageURL = "Use a full image address that starts with https://";
  if (!VISIBILITIES.includes(data.visibility))
    errors.visibility = "Choose who can see this.";
  if (!ACCESS_LEVELS.includes(data.accessLevel))
    errors.accessLevel = "Choose an access level.";

  return { data, errors };
};

const parseProfile = (body) => {
  const errors = {};
  const data = { name: text(body.name), photoURL: text(body.photoURL) };

  if (data.name.length < 2 || data.name.length > 100)
    errors.name = "Use between 2 and 100 characters.";
  if (data.photoURL && !isHttpsUrl(data.photoURL))
    errors.photoURL = "Use a full image address that starts with https://";

  return { data, errors };
};

const parseComment = (body) => {
  const data = { comment: text(body.comment) };
  const errors = {};
  if (data.comment.length < 1 || data.comment.length > 1000)
    errors.comment = "Write between 1 and 1,000 characters.";
  return { data, errors };
};

const parseReport = (body) => {
  const data = { reason: body.reason, description: text(body.description) };
  const errors = {};
  if (!REPORT_REASONS.includes(data.reason)) errors.reason = "Choose a reason.";
  if (data.description.length > 500)
    errors.description = "Use 500 characters or fewer.";
  return { data, errors };
};

const validateBody = (parse) => (req, res, next) => {
  const { data, errors } = parse(req.body ?? {});
  const messages = Object.values(errors);
  if (messages.length > 0) {
    throw badRequest("Check the highlighted fields.", errors);
  }
  req.body = data;
  next();
};

export const validateLesson = validateBody(parseLesson);
export const validateProfile = validateBody(parseProfile);
export const validateComment = validateBody(parseComment);
export const validateReport = validateBody(parseReport);
