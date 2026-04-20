import mongoose from "mongoose";

const { Schema } = mongoose;

const HeroSlideSchema = new Schema(
  {
    id: { type: String, trim: true, default: "" },
    tagline: { type: String, trim: true, default: "Featured roles" },
    headline: { type: String, trim: true, default: "Promote your open jobs here" },
    subline: { type: String, trim: true, default: "" },
    imageUrl: { type: String, trim: true, default: "" },
    ctaLabel: { type: String, trim: true, default: "Post" },
    ctaUrl: { type: String, trim: true, default: "/register" },
    showCta: { type: Boolean, default: true }
  },
  { _id: false }
);

/** Singleton-style hero promo strip (home mock + similar placements). */
const BannerSettingsSchema = new Schema(
  {
    slug: {
      type: String,
      default: "hero",
      unique: true,
      trim: true
    },
    /** Ordered hero ads; when omitted or empty-with-legacy, root fields supply one slide. */
    slides: { type: [HeroSlideSchema], default: undefined },
    tagline: {
      type: String,
      default: "Featured roles",
      trim: true
    },
    headline: {
      type: String,
      default: "Promote your open jobs here",
      trim: true
    },
    subline: {
      type: String,
      default: "",
      trim: true
    },
    imageUrl: {
      type: String,
      default: "",
      trim: true
    },
    ctaLabel: {
      type: String,
      default: "Post",
      trim: true
    },
    ctaUrl: {
      type: String,
      default: "/register",
      trim: true
    },
    showCta: {
      type: Boolean,
      default: true
    },
    /** When true and featured jobs exist, rotate jobs in the banner; otherwise show static copy above. */
    preferFeaturedJobs: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

export const BannerSettings = mongoose.model("BannerSettings", BannerSettingsSchema);
