import mongoose from "mongoose";

const { Schema } = mongoose;

const JobSchema = new Schema(
  {
    recruiter: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    company: {
      type: String,
      required: true,
      trim: true
    },
    industry: {
      type: String,
      trim: true
    },
    description: {
      type: String,
      required: true
    },
    requirements: [
      {
        type: String,
        trim: true
      }
    ],
    skills: [
      {
        type: String,
        trim: true
      }
    ],
    location: {
      type: String,
      required: true,
      trim: true
    },
    salary: {
      min: Number,
      max: Number,
      currency: {
        type: String,
        default: "INR"
      }
    },
    type: {
      type: String,
      enum: ["Full-time", "Part-time", "Contract", "Freelance", "Internship"],
      default: "Full-time"
    },
    status: {
      type: String,
      enum: ["open", "closed"],
      default: "open"
    },
    isFeatured: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

export const Job = mongoose.model("Job", JobSchema);
