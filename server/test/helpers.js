import request from "supertest";
import app from "../src/app.js";
import Lesson from "../src/models/Lesson.js";
import User from "../src/models/User.js";

export const api = () => request(app);

export const tokenFor = (claims) =>
  `Bearer ${Buffer.from(JSON.stringify(claims)).toString("base64url")}`;

let counter = 0;

export const createUser = async (fields = {}) => {
  counter += 1;
  const user = await User.create({
    uid: `uid-${counter}`,
    name: `Person ${counter}`,
    email: `person${counter}@example.com`,
    ...fields,
  });
  const auth = tokenFor({
    uid: user.uid,
    email: user.email,
    email_verified: true,
  });
  return { user, auth };
};

export const lessonBody = {
  title: "Ask before you assume",
  description: "I lost a year to a misunderstanding one question would fix.",
  category: "Relationships",
  emotionalTone: "Reflective",
};

export const createLesson = (user, fields = {}) =>
  Lesson.create({ ...lessonBody, userId: user._id, ...fields });
