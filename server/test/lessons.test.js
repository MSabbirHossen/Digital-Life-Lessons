import { describe, expect, it } from "vitest";
import Lesson from "../src/models/Lesson.js";
import {
  api,
  createLesson,
  createUser,
  lessonBody,
  tokenFor,
} from "./helpers.js";

const SECRET = "SECRET-PREMIUM-TEXT that only members may read.";
const as = (req, auth) => (auth ? req.set("Authorization", auth) : req);

describe("premium lessons", () => {
  const everyReadRoute = (author, lesson) => [
    "/api/lessons/public",
    "/api/lessons/featured",
    "/api/lessons/top-saved",
    `/api/lessons/${lesson._id}`,
    `/api/auth/profile/${author._id}`,
  ];

  it("never send their text to people without Premium", async () => {
    const { user: author } = await createUser({ isPremium: true });
    const { auth: free } = await createUser();
    const lesson = await createLesson(author, {
      description: SECRET,
      accessLevel: "Premium",
      isFeatured: true,
      favoritesCount: 1,
    });
    const other = await createLesson(author);

    for (const auth of [undefined, free]) {
      for (const path of [
        ...everyReadRoute(author, lesson),
        `/api/lessons/${other._id}/similar`,
      ]) {
        const res = await as(api().get(path), auth);
        expect(res.status, path).toBe(200);
        expect(res.text, path).toContain(lesson._id.toString());
        expect(res.text, path).not.toContain("SECRET");
      }
      const comments = await as(
        api().get(`/api/lessons/${lesson._id}/comments`),
        auth,
      );
      expect(comments.status).toBe(403);
    }
  });

  it("send their text to Premium members", async () => {
    const { user: author } = await createUser({ isPremium: true });
    const { auth } = await createUser({ isPremium: true });
    const lesson = await createLesson(author, {
      description: SECRET,
      accessLevel: "Premium",
    });
    const res = await as(api().get(`/api/lessons/${lesson._id}`), auth);
    expect(res.body.lesson.description).toBe(SECRET);
  });

  it("cannot be probed through search", async () => {
    const { user: author, auth: premium } = await createUser({ isPremium: true });
    await createLesson(author, { description: SECRET, accessLevel: "Premium" });
    const path = "/api/lessons/public?search=SECRET";
    expect((await api().get(path)).body.pagination.total).toBe(0);
    expect((await as(api().get(path), premium)).body.pagination.total).toBe(1);
  });

  it("cannot be published by free members", async () => {
    const { auth } = await createUser();
    const res = await as(api().post("/api/lessons"), auth).send({
      ...lessonBody,
      accessLevel: "Premium",
    });
    expect(res.status).toBe(403);
  });
});

describe("privacy", () => {
  it("never exposes email addresses publicly", async () => {
    const { user, auth } = await createUser();
    const lesson = await createLesson(user, { isFeatured: true });
    await as(api().post(`/api/lessons/${lesson._id}/comment`), auth).send({
      comment: "Hello",
    });
    for (const path of [
      "/api/lessons/public",
      "/api/lessons/featured",
      "/api/lessons/top-contributors-week",
      `/api/lessons/${lesson._id}`,
      `/api/lessons/${lesson._id}/comments`,
      `/api/auth/profile/${user._id}`,
    ]) {
      const res = await api().get(path);
      expect(res.status, path).toBe(200);
      expect(res.text, path).not.toContain("@example.com");
    }
  });

  it("hides private lessons from everyone but their author", async () => {
    const { user, auth } = await createUser();
    const { auth: stranger } = await createUser();
    const lesson = await createLesson(user, { visibility: "Private" });
    const path = `/api/lessons/${lesson._id}`;
    expect((await api().get(path)).status).toBe(404);
    expect((await as(api().get(path), stranger)).status).toBe(404);
    expect((await as(api().get(path), auth)).status).toBe(200);
  });
});

describe("requests", () => {
  it("treat a bad token as signed out on public routes", async () => {
    const res = await as(api().get("/api/lessons/public"), "Bearer broken");
    expect(res.status).toBe(200);
  });

  it.each(["category[$ne]=x", "category=x&category=y", "tone=nope"])(
    "reject the filter %s or ignore it safely",
    async (query) => {
      const { user } = await createUser();
      await createLesson(user);
      const res = await api().get(`/api/lessons/public?${query}`);
      expect([200, 400]).toContain(res.status);
      if (res.status === 200) expect(res.body.pagination.total).toBe(1);
    },
  );

  it("answer malformed bodies with 400", async () => {
    const { user, auth } = await createUser();
    const lesson = await createLesson(user);
    const res = await as(
      api().post(`/api/lessons/${lesson._id}/comment`),
      auth,
    ).send({ comment: { $gt: "" } });
    expect(res.status).toBe(400);
    const broken = await as(api().post("/api/lessons"), auth)
      .set("Content-Type", "application/json")
      .send("{oops");
    expect(broken.status).toBe(400);
  });
});

describe("ownership", () => {
  it("stops others from editing or deleting a lesson", async () => {
    const { user } = await createUser();
    const { auth } = await createUser();
    const { auth: moderator } = await createUser({ role: "moderator" });
    const lesson = await createLesson(user);
    const path = `/api/lessons/${lesson._id}`;
    expect((await as(api().put(path), auth).send(lessonBody)).status).toBe(403);
    expect((await as(api().delete(path), auth)).status).toBe(403);
    expect((await as(api().put(path), moderator).send(lessonBody)).status).toBe(403);
    expect((await as(api().delete(path), moderator)).status).toBe(200);
  });

  it("ignores fields an author may not set", async () => {
    const { auth } = await createUser();
    const res = await as(api().post("/api/lessons"), auth).send({
      ...lessonBody,
      isFeatured: true,
      likesCount: 999,
    });
    expect(res.status).toBe(201);
    expect(res.body.lesson).toMatchObject({ isFeatured: false, likesCount: 0 });
  });
});

describe("likes and saves", () => {
  it("keep counts correct under simultaneous clicks", async () => {
    const { user } = await createUser();
    const people = await Promise.all([1, 2, 3, 4].map(() => createUser()));
    const lesson = await createLesson(user);
    await Promise.all(
      people.flatMap(({ auth }) => [
        as(api().post(`/api/lessons/${lesson._id}/like`), auth),
        as(api().post("/api/lessons/favorites/add"), auth).send({
          lessonId: lesson._id,
        }),
        as(api().post("/api/lessons/favorites/add"), auth).send({
          lessonId: lesson._id,
        }),
      ]),
    );
    const saved = await Lesson.findById(lesson._id);
    expect(saved.likesCount).toBe(saved.likes.length);
    expect(saved.likesCount).toBe(4);
    expect(saved.favoritesCount).toBe(4);
  });

  it("do not change the lesson's updated date", async () => {
    const { user } = await createUser();
    const lesson = await createLesson(user);
    await api().get(`/api/lessons/${lesson._id}`);
    const after = await Lesson.findById(lesson._id);
    expect(after.views).toBe(1);
    expect(after.updatedAt).toEqual(lesson.updatedAt);
  });

  it("drop a saved lesson from the list once it turns private", async () => {
    const { user } = await createUser();
    const { auth } = await createUser();
    const lesson = await createLesson(user);
    await as(api().post("/api/lessons/favorites/add"), auth).send({
      lessonId: lesson._id,
    });
    const list = () =>
      as(api().get("/api/lessons/favorites/my-favorites"), auth);
    expect((await list()).body.lessons[0]).toMatchObject({
      isFavorited: true,
      userId: { name: user.name },
    });
    await Lesson.updateOne({ _id: lesson._id }, { visibility: "Private" });
    expect((await list()).body.lessons).toHaveLength(0);
  });
});

describe("reports", () => {
  it("can be filed once and reviewed by a moderator", async () => {
    const { user } = await createUser();
    const { auth } = await createUser();
    const { auth: moderator } = await createUser({ role: "moderator" });
    const lesson = await createLesson(user);
    const file = () =>
      as(api().post(`/api/lessons/${lesson._id}/report`), auth).send({
        reason: "Other",
      });
    expect((await file()).status).toBe(201);
    expect((await file()).status).toBe(409);

    const path = "/api/lessons/admin/reports";
    expect((await as(api().get(`${path}/all`), auth)).status).toBe(403);
    const pending = await as(api().get(`${path}/all?status=Pending`), moderator);
    expect(pending.body.reports).toHaveLength(1);
    await as(
      api().post(`${path}/${pending.body.reports[0]._id}/resolve`),
      moderator,
    );
    const after = await as(api().get(`${path}/all?status=Pending`), moderator);
    expect(after.body.reports).toHaveLength(0);
  });
});

describe("rate limits", () => {
  it("stop one person from flooding comments without blocking others", async () => {
    const { user, auth } = await createUser();
    const { auth: other } = await createUser();
    const lesson = await createLesson(user);
    const comment = (who) =>
      as(api().post(`/api/lessons/${lesson._id}/comment`), who).send({
        comment: "Hi",
      });
    // 21 requests exceed the limit even if a one-minute window rolls over.
    const codes = [];
    for (let i = 0; i < 21; i += 1) codes.push((await comment(auth)).status);
    expect(codes).toContain(429);
    expect((await comment(other)).status).toBe(201);
  });
});

it("health and unknown routes answer correctly", async () => {
  expect((await api().get("/api/health")).status).toBe(200);
  expect((await api().get("/api/health/ready")).status).toBe(200);
  expect((await api().get("/api/nope")).status).toBe(404);
  expect(
    (await as(api().get("/api/auth/me"), tokenFor({ uid: "ghost" }))).status,
  ).toBe(404);
});
