import mongoose from "mongoose";
import {
  ACCESS_LEVELS,
  EMOTIONAL_TONES,
  LESSON_CATEGORIES,
  VISIBILITIES,
} from "../constants.js";

const lessonSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      required: true,
      enum: LESSON_CATEGORIES,
    },
    emotionalTone: {
      type: String,
      required: true,
      enum: EMOTIONAL_TONES,
    },
    imageURL: {
      type: String,
      default: null,
    },
    visibility: {
      type: String,
      enum: VISIBILITIES,
      default: "Public",
    },
    accessLevel: {
      type: String,
      enum: ACCESS_LEVELS,
      default: "Free",
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    likesCount: {
      type: Number,
      default: 0,
    },
    favoritesCount: {
      type: Number,
      default: 0,
    },
    views: {
      type: Number,
      default: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

lessonSchema.index({ userId: 1, createdAt: -1 });
lessonSchema.index({ visibility: 1, createdAt: -1 });
lessonSchema.index({ visibility: 1, favoritesCount: -1, createdAt: -1 });
lessonSchema.index({ visibility: 1, likesCount: -1, createdAt: -1 });
lessonSchema.index({ visibility: 1, category: 1, createdAt: -1 });
lessonSchema.index({ visibility: 1, emotionalTone: 1, createdAt: -1 });
lessonSchema.index({ isFeatured: 1, visibility: 1 });

export default mongoose.model("Lesson", lessonSchema);
