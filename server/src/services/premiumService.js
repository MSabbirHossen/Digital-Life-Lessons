import Stripe from "stripe";
import { config } from "../config/config.js";
import User from "../models/User.js";

export const stripe = new Stripe(config.stripe.secretKey);

const idOf = (value) => (typeof value === "string" ? value : value?.id) || null;

/** Safe to call more than once for the same session. */
export const grantPremium = (session) =>
  User.findByIdAndUpdate(
    session.metadata?.userId,
    {
      isPremium: true,
      stripePaymentIntentId: idOf(session.payment_intent),
      ...(session.customer
        ? { stripeCustomerId: idOf(session.customer) }
        : {}),
    },
    { returnDocument: "after" },
  );

export const revokePremium = async (paymentIntent) => {
  const paymentIntentId = idOf(paymentIntent);
  if (!paymentIntentId) return null;

  const user = await User.findOneAndUpdate(
    { stripePaymentIntentId: paymentIntentId },
    { isPremium: false },
    { returnDocument: "after" },
  );
  if (user) return user;

  // Purchases made before payment intents were stored: ask Stripe who paid.
  const { data } = await stripe.checkout.sessions.list({
    payment_intent: paymentIntentId,
    limit: 1,
  });
  const userId = data[0]?.metadata?.userId;
  return userId
    ? User.findByIdAndUpdate(
        userId,
        { isPremium: false, stripePaymentIntentId: paymentIntentId },
        { returnDocument: "after" },
      )
    : null;
};
