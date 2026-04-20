import mongoose from "mongoose";

const { Schema } = mongoose;

const ApplicationSchema = new Schema(
  {
    job: {
      type: Schema.Types.ObjectId,
      ref: "Job",
      required: true
    },
    candidate: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    status: {
      type: String,
      enum: ["applied", "shortlisted", "hired", "rejected", "withdrawn"],
      default: "applied"
    },
    resumeUrl: {
      type: String
    },
    coverLetter: {
      type: String
    }
  },
  { timestamps: true }
);

// Ensure a candidate can only apply once to a specific job
ApplicationSchema.index({ job: 1, candidate: 1 }, { unique: true });

export const Application = mongoose.model("Application", ApplicationSchema);
