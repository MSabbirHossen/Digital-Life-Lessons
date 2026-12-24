import mongoose from "mongoose";
import { REPORT_REASONS } from "../constants.js";

const lessonReportSchema = new mongoose.Schema(
  {
    lessonId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lesson",
      required: true,
    },
    reporterUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reason: {
      type: String,
      required: true,
      enum: REPORT_REASONS,
    },
    description: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: ["Pending", "Reviewed", "Deleted"],
      default: "Pending",
    },
  },
  { timestamps: true },
);

lessonReportSchema.index({ reporterUserId: 1 });
lessonReportSchema.index(
  { lessonId: 1, reporterUserId: 1 },
  { unique: true },
);
lessonReportSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model("LessonReport", lessonReportSchema);
