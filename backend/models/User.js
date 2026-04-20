import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const { Schema } = mongoose;

const UserSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    firebaseUid: {
      type: String,
      sparse: true,
      unique: true,
      trim: true
    },
    password: {
      type: String,
      required: true,
      minlength: 6
    },
    role: {
      type: String,
      enum: ["candidate", "recruiter", "admin"],
      required: true
    },
    isAdmin: {
      type: Boolean,
      default: false
    },
    isVerified: {
      type: Boolean,
      default: false
    },
    subscription: {
      tier: {
        type: String,
        enum: ["free", "premium", "enterprise"],
        default: "free"
      },
      expiresAt: Date
    },
    avatarUrl: {
      type: String
    },
    isOnline: {
      type: Boolean,
      default: false
    },
    lastActiveAt: {
      type: Date
    },
    phone: {
      type: String,
      trim: true
    },
    companyName: {
      type: String,
      trim: true
    },
    companyWebsite: {
      type: String,
      trim: true
    },
    industry: {
      type: String,
      trim: true
    },
    companySize: {
      type: String,
      trim: true
    },
    companyDescription: {
      type: String,
      trim: true
    }
  },
  { timestamps: true }
);

UserSchema.pre("save", async function hashPassword(next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

UserSchema.methods.comparePassword = async function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

export const User = mongoose.model("User", UserSchema);

