import { config } from "../config/config.js";
import { PREMIUM_PRICE } from "../constants.js";
import WebhookLog from "../models/WebhookLog.js";
import {
  grantPremium,
  revokePremium,
  stripe,
} from "../services/premiumService.js";
import { badRequest, forbidden } from "../utils/httpError.js";

export const createCheckoutSession = async (req, res) => {
  const user = req.dbUser;
  if (user.isPremium) throw badRequest("You already have Premium.");

  const metadata = { userId: user._id.toString() };
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    line_items: [
      {
        price_data: {
          currency: PREMIUM_PRICE.currency,
          product_data: {
            name: "Digital Life Lessons Premium",
            description: "Lifetime access to every premium lesson",
          },
          unit_amount: PREMIUM_PRICE.unitAmount,
        },
        quantity: 1,
      },
    ],
    success_url: `${config.primaryClientUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${config.primaryClientUrl}/payment/cancel`,
    customer_email: user.email,
    metadata,
    payment_intent_data: { metadata },
  });

  res.json({ success: true, url: session.url });
};

/**
 * Called when the buyer returns from Stripe. It reads the session from Stripe
 * itself, so Premium still activates if the webhook is late or misconfigured.
 */
export const verifyPayment = async (req, res) => {
  const { sessionId } = req.body ?? {};
  if (typeof sessionId !== "string" || !/^cs_\w+$/.test(sessionId)) {
    throw badRequest("Invalid payment session");
  }

  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ["payment_intent.latest_charge"],
  });

  if (session.metadata?.userId !== req.dbUser._id.toString()) {
    throw forbidden("This payment belongs to another account.");
  }

  const charge = session.payment_intent?.latest_charge;
  const isSettled =
    session.payment_status === "paid" && !charge?.refunded && !charge?.disputed;

  const user = isSettled ? await grantPremium(session) : req.dbUser;
  res.json({ success: true, isPremium: user.isPremium });
};

const handlers = {
  "checkout.session.completed": (session) =>
    session.payment_status === "paid" ? grantPremium(session) : undefined,
  "checkout.session.async_payment_succeeded": (session) =>
    grantPremium(session),
  "charge.refunded": (charge) =>
    charge.refunded ? revokePremium(charge.payment_intent) : undefined,
  "charge.dispute.closed": (dispute) =>
    dispute.status === "lost"
      ? revokePremium(dispute.payment_intent)
      : undefined,
};

const recordEvent = (event, fields) =>
  WebhookLog.updateOne(
    { stripeEventId: event.id },
    { $set: { eventType: event.type, ...fields } },
    { upsert: true },
  );

export const handleStripeWebhook = async (req, res) => {
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      req.headers["stripe-signature"],
      config.stripe.webhookSecret,
    );
  } catch {
    throw badRequest("Invalid webhook signature");
  }

  const handler = handlers[event.type];
  if (!handler) return res.json({ received: true });

  const seen = await WebhookLog.findOne({ stripeEventId: event.id }).lean();
  if (seen?.processed) return res.json({ received: true, duplicate: true });

  try {
    const user = await handler(event.data.object);
    if (user === null) {
      // The account is gone. Retrying cannot help, so record it for follow-up.
      console.error(
        JSON.stringify({
          level: "error",
          message: "Stripe event has no matching account",
          eventId: event.id,
          eventType: event.type,
        }),
      );
    }
    await recordEvent(event, {
      processed: true,
      userId: user?._id,
      error: user === null ? "No matching account" : null,
    });
  } catch (error) {
    await recordEvent(event, { processed: false, error: error.message });
    throw error; // A 500 tells Stripe to retry.
  }

  res.json({ received: true });
};

export const getPaymentStatus = (req, res) => {
  res.json({ success: true, isPremium: req.dbUser.isPremium });
};
