import mongoose from "mongoose";
import { ROLES } from "../constants.js";

const userSchema = new mongoose.Schema(
  {
    uid: {
      type: String,
      required: true,
      unique: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    photoURL: {
      type: String,
      default: "",
    },
    role: {
      type: String,
      enum: ROLES,
      default: "user",
    },
    isPremium: {
      type: Boolean,
      default: false,
    },
    specialBadge: {
      type: Boolean,
      default: false,
    },
    lessonsCreated: {
      type: Number,
      default: 0,
    },
    lessonsSaved: {
      type: Number,
      default: 0,
    },
    stripeCustomerId: {
      type: String,
      default: null,
    },
    // Links a refund or lost dispute back to the account that paid.
    stripePaymentIntentId: {
      type: String,
      default: null,
    },
  },
  { timestamps: true },
);

userSchema.index({ role: 1 });
userSchema.index({ stripePaymentIntentId: 1 }, { sparse: true });

export default mongoose.model("User", userSchema);
