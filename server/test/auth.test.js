import { describe, expect, it } from "vitest";
import { firebaseAuth } from "../src/config/firebase.js";
import Comment from "../src/models/Comment.js";
import Lesson from "../src/models/Lesson.js";
import User from "../src/models/User.js";
import { api, createLesson, createUser, tokenFor } from "./helpers.js";

const register = (claims, body = {}) =>
  api().post("/api/auth/register").set("Authorization", tokenFor(claims)).send(body);

describe("account sync", () => {
  it("does not make an unverified email an admin", async () => {
    const claims = { uid: "x", email: "owner@example.com" };
    const res = await register({ ...claims, email_verified: false });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("user");

    const verified = await register({ ...claims, email_verified: true });
    expect(verified.body.user.role).toBe("admin");
  });

  it("never overwrites a saved name on later sign-ins", async () => {
    const claims = { uid: "a", email: "a@example.com" };
    await register(claims, { name: "Ayesha" });
    const again = await register(claims, { name: "User" });
    expect(again.status).toBe(200);
    expect(again.body.user.name).toBe("Ayesha");
  });

  it("creates one account when two sign-ins arrive together", async () => {
    const claims = { uid: "race", email: "race@example.com" };
    const results = await Promise.all([1, 2, 3].map(() => register(claims)));
    expect(results.every((res) => res.status < 300)).toBe(true);
    expect(await User.countDocuments()).toBe(1);
  });

  it("only lets a verified email take over an existing account", async () => {
    const { user } = await createUser({ email: "old@example.com" });
    const claims = { uid: "new-uid", email: "old@example.com" };
    expect((await register({ ...claims, email_verified: false })).status).toBe(409);
    const res = await register({ ...claims, email_verified: true });
    expect(res.body.user._id).toBe(user._id.toString());
  });

  it("ignores role and premium flags sent by the client", async () => {
    const res = await register(
      { uid: "b", email: "b@example.com" },
      { role: "admin", isPremium: true },
    );
    expect(res.body.user).toMatchObject({ role: "user", isPremium: false });
  });

  it("does not return payment identifiers", async () => {
    const { auth } = await createUser({ stripeCustomerId: "cus_1" });
    const res = await api().get("/api/auth/me").set("Authorization", auth);
    expect(res.body.user).not.toHaveProperty("stripeCustomerId");
  });
});

describe("profile", () => {
  it("rejects unsafe photo addresses", async () => {
    const { auth } = await createUser();
    const res = await api()
      .put("/api/auth/profile")
      .set("Authorization", auth)
      .send({ name: "Rafi", photoURL: "javascript:alert(1)" });
    expect(res.status).toBe(400);
    expect(res.body.errors).toHaveProperty("photoURL");
  });
});

describe("admin routes", () => {
  it.each(["user", "moderator"])("are closed to a %s", async (role) => {
    const { auth } = await createUser({ role });
    const res = await api().get("/api/auth/admin/users").set("Authorization", auth);
    expect(res.status).toBe(403);
  });

  it("stop an admin from changing their own role", async () => {
    const { user, auth } = await createUser({ role: "admin" });
    const res = await api()
      .post("/api/auth/admin/assign-role")
      .set("Authorization", auth)
      .send({ userId: user._id, role: "user" });
    expect(res.status).toBe(400);
  });

  it("require a user id", async () => {
    const { auth } = await createUser({ role: "admin" });
    const res = await api()
      .post("/api/auth/admin/delete-user")
      .set("Authorization", auth)
      .send({});
    expect(res.status).toBe(400);
    expect(await User.countDocuments()).toBe(1);
  });
});

describe("deleting an account", () => {
  it("removes the sign-in and content, and corrects other counters", async () => {
    const { auth: admin } = await createUser({ role: "admin" });
    const { user: gone, auth: goneAuth } = await createUser();
    const { user: other, auth: otherAuth } = await createUser();
    const mine = [await createLesson(gone), await createLesson(gone)];
    const kept = await createLesson(other);

    const save = (auth, lesson) =>
      api()
        .post("/api/lessons/favorites/add")
        .set("Authorization", auth)
        .send({ lessonId: lesson._id });
    await save(otherAuth, mine[0]);
    await save(otherAuth, mine[1]);
    await save(goneAuth, kept);
    await api().post(`/api/lessons/${kept._id}/like`).set("Authorization", goneAuth);
    await Comment.create({ lessonId: kept._id, userId: gone._id, comment: "Hi" });

    const res = await api()
      .post("/api/auth/admin/delete-user")
      .set("Authorization", admin)
      .send({ userId: gone._id });
    expect(res.status).toBe(200);
    expect(firebaseAuth.deleteUser).toHaveBeenCalledWith(gone.uid);
    expect(await User.findById(gone._id)).toBeNull();
    expect((await User.findById(other._id)).lessonsSaved).toBe(0);
    expect(await Lesson.countDocuments()).toBe(1);
    expect(await Lesson.findById(kept._id)).toMatchObject({
      favoritesCount: 0,
      likesCount: 0,
    });
    expect(await Comment.countDocuments()).toBe(0);
  });

  it("keeps the data when the sign-in cannot be removed", async () => {
    const { user, auth } = await createUser();
    firebaseAuth.deleteUser.mockRejectedValueOnce(new Error("offline"));
    const res = await api().delete("/api/auth/me").set("Authorization", auth);
    expect(res.status).toBe(500);
    expect(await User.findById(user._id)).not.toBeNull();
  });

  it("does not let the only admin leave", async () => {
    const { auth } = await createUser({ role: "admin" });
    const res = await api().delete("/api/auth/me").set("Authorization", auth);
    expect(res.status).toBe(400);
  });
});
