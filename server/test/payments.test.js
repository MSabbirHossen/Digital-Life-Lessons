import { afterEach, describe, expect, it, vi } from "vitest";
import User from "../src/models/User.js";
import WebhookLog from "../src/models/WebhookLog.js";
import { stripe } from "../src/services/premiumService.js";
import { api, createUser } from "./helpers.js";

afterEach(() => vi.restoreAllMocks());

const sendEvent = (id, type, object, secret = "whsec_test") => {
  const payload = JSON.stringify({ id, object: "event", type, data: { object } });
  return api()
    .post("/api/stripe/webhook")
    .set("Content-Type", "application/json")
    .set(
      "Stripe-Signature",
      stripe.webhooks.generateTestHeaderString({ payload, secret }),
    )
    .send(payload);
};

const paidSession = (user, fields = {}) => ({
  id: "cs_test_1",
  payment_status: "paid",
  payment_intent: "pi_1",
  metadata: { userId: user._id.toString() },
  ...fields,
});

const isPremium = async (user) => (await User.findById(user._id)).isPremium;

describe("Stripe webhook", () => {
  it("rejects a forged signature", async () => {
    const { user } = await createUser();
    const res = await sendEvent(
      "evt_1",
      "checkout.session.completed",
      paidSession(user),
      "whsec_wrong",
    );
    expect(res.status).toBe(400);
    expect(await isPremium(user)).toBe(false);
  });

  it("recovers when Stripe retries after a failure", async () => {
    const { user } = await createUser();
    const send = () =>
      sendEvent("evt_2", "checkout.session.completed", paidSession(user));

    vi.spyOn(User, "findByIdAndUpdate").mockRejectedValueOnce(new Error("blip"));
    expect((await send()).status).toBe(500);
    expect((await send()).status).toBe(200);
    expect(await isPremium(user)).toBe(true);
    expect((await send()).body.duplicate).toBe(true);
    expect(await WebhookLog.find().lean()).toMatchObject([{ processed: true }]);
  });

  it("removes Premium on a full refund, and a replay does not restore it", async () => {
    const { user } = await createUser();
    const pay = () =>
      sendEvent("evt_3", "checkout.session.completed", paidSession(user));
    await pay();

    await sendEvent("evt_4", "charge.refunded", {
      refunded: false,
      payment_intent: "pi_1",
    });
    expect(await isPremium(user)).toBe(true);

    await sendEvent("evt_5", "charge.refunded", {
      refunded: true,
      payment_intent: "pi_1",
    });
    expect(await isPremium(user)).toBe(false);
    await pay();
    expect(await isPremium(user)).toBe(false);
  });

  it("finds older purchases through Stripe when refunding", async () => {
    const { user } = await createUser({ isPremium: true });
    vi.spyOn(stripe.checkout.sessions, "list").mockResolvedValue({
      data: [paidSession(user)],
    });
    await sendEvent("evt_6", "charge.refunded", {
      refunded: true,
      payment_intent: "pi_1",
    });
    expect(await isPremium(user)).toBe(false);
  });
});

describe("returning from checkout", () => {
  const verify = (auth) =>
    api()
      .post("/api/stripe/verify-payment")
      .set("Authorization", auth)
      .send({ sessionId: "cs_test_1" });
  const stripeReturns = (session) =>
    vi.spyOn(stripe.checkout.sessions, "retrieve").mockResolvedValue(session);

  it("activates Premium for the buyer only", async () => {
    const { user, auth } = await createUser();
    const { auth: stranger } = await createUser();
    stripeReturns(paidSession(user));
    expect((await verify(stranger)).status).toBe(403);
    expect((await verify(auth)).body.isPremium).toBe(true);
    expect(await isPremium(user)).toBe(true);
  });

  it("does not reactivate a refunded or unpaid session", async () => {
    const { user, auth } = await createUser();
    stripeReturns(
      paidSession(user, {
        payment_intent: { id: "pi_1", latest_charge: { refunded: true } },
      }),
    );
    expect((await verify(auth)).body.isPremium).toBe(false);
    stripeReturns(paidSession(user, { payment_status: "unpaid" }));
    expect((await verify(auth)).body.isPremium).toBe(false);
    expect(await isPremium(user)).toBe(false);
  });

  it("hides Stripe's own error details", async () => {
    const { auth } = await createUser();
    vi.spyOn(stripe.checkout.sessions, "retrieve").mockRejectedValue(
      Object.assign(new Error("Invalid API Key sk_test_x"), { statusCode: 401 }),
    );
    const res = await verify(auth);
    expect(res.status).toBe(500);
    expect(res.text).not.toContain("API Key");
  });
});
