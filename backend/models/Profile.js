import mongoose from "mongoose";

const { Schema } = mongoose;

const ProfileSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true
    },
    title: {
      type: String,
      trim: true
    },
    phone: {
      type: String,
      trim: true
    },
    currentCompany: {
      type: String,
      trim: true
    },
    industry: {
      type: String,
      trim: true
    },
    yearsOfExperience: {
      type: Number,
      min: 0
    },
    preferredLocations: [
      {
        type: String,
        trim: true
      }
    ],
    preferredJobTypes: [
      {
        type: String,
        trim: true
      }
    ],
    expectedSalary: {
      type: String,
      trim: true
    },
    noticePeriod: {
      type: String,
      trim: true
    },
    summary: {
      type: String,
      trim: true
    },
    skills: [
      {
        type: String,
        trim: true
      }
    ],
    experience: [
      {
        company: String,
        role: String,
        startDate: Date,
        endDate: Date,
        isCurrent: Boolean,
        location: String,
        description: String
      }
    ],
    education: [
      {
        institution: String,
        degree: String,
        fieldOfStudy: String,
        startYear: Number,
        endYear: Number,
        grade: String
      }
    ],
    projects: [
      {
        title: String,
        description: String,
        link: String,
        technologies: [String]
      }
    ],
    languages: [
      {
        language: String,
        proficiency: String
      }
    ],
    location: {
      type: String,
      trim: true
    },
    resumeUrl: {
      type: String
    },
    links: {
      linkedin: String,
      github: String,
      portfolio: String,
      twitter: String
    }
  },
  { timestamps: true }
);

export const Profile = mongoose.model("Profile", ProfileSchema);

