/**
 * Runs the real API for browser tests: an in-memory MongoDB with sample data,
 * and a minimal stand-in for the Firebase Auth emulator (which needs Java).
 * Every account uses the password "password123".
 */
import { generateKeyPairSync, randomUUID } from "node:crypto";
import express from "express";
import { MongoMemoryServer } from "mongodb-memory-server";

const API_PORT = 5055;
const AUTH_PORT = 9099;
const PROJECT = "demo-lessons";

// --- Auth stand-in ---------------------------------------------------------

const accounts = new Map(); // uid -> account

const addAccount = (email, { password = "password123", displayName, emailVerified = false, uid = randomUUID() } = {}) => {
  const account = { localId: uid, email: email.toLowerCase(), password, displayName, emailVerified };
  accounts.set(uid, account);
  return account;
};

const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const tokenFor = (account) => {
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    iss: `https://securetoken.google.com/${PROJECT}`,
    aud: PROJECT,
    sub: account.localId,
    user_id: account.localId,
    auth_time: now,
    iat: now,
    exp: now + 3600,
    email: account.email,
    email_verified: account.emailVerified,
    name: account.displayName,
    firebase: { identities: { email: [account.email] }, sign_in_provider: "password" },
  };
  return `${encode({ alg: "none", typ: "JWT" })}.${encode(claims)}.`;
};
const session = (account) => ({
  localId: account.localId,
  email: account.email,
  displayName: account.displayName,
  idToken: tokenFor(account),
  refreshToken: account.localId,
  expiresIn: "3600",
});
const publicAccount = ({ password: _password, ...rest }) => ({
  ...rest,
  providerUserInfo: [{ providerId: "password", rawId: rest.email, email: rest.email }],
  validSince: "0",
  createdAt: "0",
  lastLoginAt: "0",
});
const byEmail = (email) =>
  [...accounts.values()].find((a) => a.email === email?.toLowerCase());
const byToken = (token) =>
  accounts.get(JSON.parse(Buffer.from(token.split(".")[1], "base64url")).sub);
const fail = (res, message) => res.status(400).json({ error: { code: 400, message } });

const authServer = express();
authServer.use((req, res, next) => {
  res.set({
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "*",
  });
  if (req.method === "OPTIONS") return res.end();
  next();
});
authServer.use(express.json(), express.urlencoded({ extended: false }));

const v1 = "/identitytoolkit.googleapis.com/v1";
authServer.post(`${v1}/accounts\\:signUp`, (req, res) => {
  if (byEmail(req.body.email)) return fail(res, "EMAIL_EXISTS");
  res.json(session(addAccount(req.body.email, { password: req.body.password })));
});
authServer.post(`${v1}/accounts\\:signInWithPassword`, (req, res) => {
  const account = byEmail(req.body.email);
  if (account?.password !== req.body.password) return fail(res, "INVALID_LOGIN_CREDENTIALS");
  res.json(session(account));
});
authServer.post(`${v1}/accounts\\:lookup`, (req, res) => {
  const account = byToken(req.body.idToken);
  if (!account) return fail(res, "USER_NOT_FOUND");
  res.json({ users: [publicAccount(account)] });
});
authServer.post(`${v1}/accounts\\:update`, (req, res) => {
  const account = byToken(req.body.idToken);
  account.displayName = req.body.displayName ?? account.displayName;
  res.json({ ...publicAccount(account), ...session(account) });
});
authServer.post(`${v1}/accounts\\:sendOobCode`, (req, res) => res.json({ email: req.body.email }));
authServer.post("/securetoken.googleapis.com/v1/token", (req, res) => {
  const account = accounts.get(req.body.refresh_token);
  if (!account) return fail(res, "USER_NOT_FOUND");
  const { idToken } = session(account);
  res.json({ id_token: idToken, access_token: idToken, refresh_token: account.localId, expires_in: "3600", user_id: account.localId, token_type: "Bearer" });
});
// Admin SDK
authServer.post(`${v1}/projects/:project/accounts\\:lookup`, (req, res) => {
  const users = (req.body.localId ?? []).map((id) => accounts.get(id)).filter(Boolean);
  res.json(users.length ? { users: users.map(publicAccount) } : {});
});
authServer.post(`${v1}/projects/:project/accounts\\:delete`, (req, res) => {
  accounts.delete(req.body.localId);
  res.json({});
});

// --- API -------------------------------------------------------------------

const mongo = await MongoMemoryServer.create();
const { privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});
Object.assign(process.env, {
  NODE_ENV: "test",
  MONGODB_URI: mongo.getUri(),
  FIREBASE_AUTH_EMULATOR_HOST: `127.0.0.1:${AUTH_PORT}`,
  FIREBASE_PROJECT_ID: PROJECT,
  FIREBASE_CLIENT_EMAIL: `test@${PROJECT}.iam.gserviceaccount.com`,
  FIREBASE_PRIVATE_KEY: privateKey,
  STRIPE_SECRET_KEY: "sk_test_placeholder",
  STRIPE_WEBHOOK_SECRET: "whsec_test",
});

const { default: app } = await import("../src/app.js");
const { connectDB } = await import("../src/config/database.js");
const { default: User } = await import("../src/models/User.js");
const { default: Lesson } = await import("../src/models/Lesson.js");
const { default: LessonReport } = await import("../src/models/LessonReport.js");
await connectDB();

const person = async (name, fields = {}) => {
  const email = `${name.split(" ")[0].toLowerCase()}@example.com`;
  const { localId } = addAccount(email, { displayName: name, emailVerified: true });
  return User.create({ uid: localId, name, email, ...fields });
};
const nadia = await person("Nadia Rahman", { isPremium: true });
const tomal = await person("Tomal Karim");
await person("Admin Person", { role: "admin" });

const day = 24 * 60 * 60 * 1000;
const samples = [
  [nadia, "Ask the awkward question on day one", "Career", "Thoughtful", "I spent four months building the wrong report because I was embarrassed to ask who would read it. On the last day my manager said she only needed one number.\n\nNow I ask on the first day, even when the room goes quiet. It has never once made things worse."],
  [tomal, "Never lend money you need back by Friday", "Finance", "Cautionary", "He was my closest friend and he meant every word. The money still came three months late, and by then we were not speaking. I give now, or I say no."],
  [nadia, "My grandmother danced at every wedding, badly", "Relationships", "Joyful", "Nobody remembers who danced well. Everyone remembers that she pulled the shy ones off their chairs."],
  [tomal, "Your body keeps the overtime you do not log", "Health", "Reflective", "I was proud of the late nights until a doctor asked me to describe my last proper meal."],
  [nadia, "I failed the exam twice and it still counted", "Learning", "Inspiring", "The certificate does not say which attempt it was. I checked."],
  [tomal, "Do not cut your own hair before a job interview", "Other", "Humorous", "The hat was not a solution. The hat was a second problem."],
  [nadia, "You will be somebody's old photograph", "Spirituality", "Profound", "I found a picture of a man in my father's house whom no one alive could name."],
  [tomal, "জীবনের ছোট ছোট ভুলগুলোই আমাদের বড় শিক্ষক", "Personal Growth", "Reflective", "ভুল করলে লজ্জা পাওয়ার কিছু নেই। ভুল থেকে না শেখাটাই আসল ভুল।"],
];
const lessons = [];
for (const [index, [author, title, category, emotionalTone, description]] of samples.entries()) {
  lessons.push(
    await Lesson.create({
      userId: author._id, title, category, emotionalTone, description,
      isFeatured: index < 6, favoritesCount: index < 3 ? 12 - index * 4 : 0, views: 40 + index * 13,
      createdAt: new Date(Date.now() - index * day),
    }),
  );
}
await Lesson.create({
  userId: nadia._id, title: "What I tell every new manager in their first week", category: "Career",
  emotionalTone: "Thoughtful", accessLevel: "Premium", description: "MEMBERS-ONLY-TEXT: listen for a week before you change anything.",
});
await User.updateOne({ _id: nadia._id }, { lessonsCreated: 5 });
await User.updateOne({ _id: tomal._id }, { lessonsCreated: 4 });
await LessonReport.create({
  lessonId: lessons[1]._id, reporterUserId: nadia._id, reason: "Misleading or False Information", description: "This is advice, not a lesson.",
});

authServer.listen(AUTH_PORT, "127.0.0.1");
app.listen(API_PORT, "127.0.0.1", () => console.log(`Test API ready on ${API_PORT}`));
