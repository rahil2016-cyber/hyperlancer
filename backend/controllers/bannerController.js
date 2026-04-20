import crypto from "node:crypto";
import { BannerSettings } from "../models/BannerSettings.js";
import { getMySQLPool, isMySQLMode } from "../config/mysql.js";

const DEFAULTS = {
  slug: "hero",
  tagline: "Featured roles",
  headline: "Promote your open jobs here",
  subline: "",
  imageUrl: "",
  ctaLabel: "Post",
  ctaUrl: "/register",
  showCta: true,
  preferFeaturedJobs: true
};

const MAX_SLIDES = 25;

const newSlideId = () => `s-${crypto.randomUUID()}`;

const slideFromDefaults = () => ({
  id: newSlideId(),
  tagline: DEFAULTS.tagline,
  headline: DEFAULTS.headline,
  subline: "",
  imageUrl: "",
  ctaLabel: DEFAULTS.ctaLabel,
  ctaUrl: DEFAULTS.ctaUrl,
  showCta: true
});

const normalizeSlide = (raw) => {
  if (!raw || typeof raw !== "object") return null;
  const showCta = raw.showCta !== false && raw.show_cta !== 0 && raw.show_cta !== false;
  const id = String(raw.id || raw._id || "").trim() || newSlideId();
  let ctaUrl = String(raw.ctaUrl ?? raw.cta_url ?? DEFAULTS.ctaUrl).trim() || "/register";
  if (typeof ctaUrl === "string" && !ctaUrl) ctaUrl = "/register";
  return {
    id,
    tagline: String(raw.tagline ?? DEFAULTS.tagline).trim() || DEFAULTS.tagline,
    headline: String(raw.headline ?? DEFAULTS.headline).trim() || DEFAULTS.headline,
    subline: String(raw.subline ?? "").trim(),
    imageUrl: String(raw.imageUrl ?? raw.image_url ?? "").trim(),
    ctaLabel: String(raw.ctaLabel ?? raw.cta_label ?? DEFAULTS.ctaLabel).trim() || DEFAULTS.ctaLabel,
    ctaUrl,
    showCta
  };
};

const ensureSlideIds = (slides) =>
  (Array.isArray(slides) ? slides : []).map((s) => {
    const n = normalizeSlide(s);
    return n ? { ...n, id: n.id || newSlideId() } : null;
  }).filter(Boolean);

const legacyRowToSlide = (row) =>
  normalizeSlide({
    id: "legacy",
    tagline: row.tagline,
    headline: row.headline,
    subline: row.subline,
    imageUrl: row.image_url,
    ctaLabel: row.cta_label,
    ctaUrl: row.cta_url,
    showCta: row.show_cta
  });

const slideFromDocRoot = (doc) =>
  normalizeSlide({
    id: "legacy",
    tagline: doc.tagline,
    headline: doc.headline,
    subline: doc.subline,
    imageUrl: doc.imageUrl,
    ctaLabel: doc.ctaLabel,
    ctaUrl: doc.ctaUrl,
    showCta: doc.showCta
  });

const parseMySQLSlidesJson = (row) => {
  const raw = row.slides_json;
  if (raw != null && String(raw).trim() !== "") {
    try {
      const arr = JSON.parse(String(raw));
      if (Array.isArray(arr)) return arr.map(normalizeSlide).filter(Boolean);
    } catch {
      return [];
    }
    return [];
  }
  return null;
};

const resolveSlidesMongo = (doc) => {
  if (doc.slides != null && Array.isArray(doc.slides)) {
    if (doc.slides.length === 0) return [];
    return ensureSlideIds(doc.slides).slice(0, MAX_SLIDES);
  }
  const one = slideFromDocRoot(doc);
  return one ? [one] : [];
};

const resolveSlidesMySQL = (row) => {
  const parsed = parseMySQLSlidesJson(row);
  if (parsed !== null) return parsed.slice(0, MAX_SLIDES);
  const one = legacyRowToSlide(row);
  return one ? [one] : [];
};

const flattenFirstSlide = (slides) => {
  const s = slides[0];
  if (!s) {
    return {
      tagline: DEFAULTS.tagline,
      headline: DEFAULTS.headline,
      subline: "",
      imageUrl: "",
      ctaLabel: DEFAULTS.ctaLabel,
      ctaUrl: DEFAULTS.ctaUrl,
      showCta: true
    };
  }
  return {
    tagline: s.tagline,
    headline: s.headline,
    subline: s.subline || "",
    imageUrl: s.imageUrl || "",
    ctaLabel: s.ctaLabel,
    ctaUrl: s.ctaUrl,
    showCta: s.showCta
  };
};

const publicPayload = (preferFeaturedJobs, slides) => ({
  preferFeaturedJobs: !!preferFeaturedJobs,
  slides,
  ...flattenFirstSlide(slides)
});

const mirrorRootFromFirstSlideMongo = (doc, slides) => {
  if (!slides.length) {
    doc.tagline = DEFAULTS.tagline;
    doc.headline = DEFAULTS.headline;
    doc.subline = "";
    doc.imageUrl = "";
    doc.ctaLabel = DEFAULTS.ctaLabel;
    doc.ctaUrl = DEFAULTS.ctaUrl;
    doc.showCta = true;
    return;
  }
  const s = slides[0];
  doc.tagline = s.tagline;
  doc.headline = s.headline;
  doc.subline = s.subline || "";
  doc.imageUrl = s.imageUrl || "";
  doc.ctaLabel = s.ctaLabel;
  doc.ctaUrl = s.ctaUrl;
  doc.showCta = s.showCta;
};

const ALLOWED_UPDATE = [
  "tagline",
  "headline",
  "subline",
  "imageUrl",
  "ctaLabel",
  "ctaUrl",
  "showCta",
  "preferFeaturedJobs"
];

export const getHeroBanner = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [rows] = await pool.query("SELECT * FROM banner_settings WHERE slug = 'hero' LIMIT 1");
      let row = rows[0];
      if (!row) {
        await pool.query("INSERT INTO banner_settings (slug) VALUES ('hero')");
        const [created] = await pool.query("SELECT * FROM banner_settings WHERE slug = 'hero' LIMIT 1");
        row = created[0];
      }
      const slides = resolveSlidesMySQL(row);
      return res.status(200).json({
        success: true,
        data: publicPayload(row.prefer_featured_jobs, slides)
      });
    }

    let doc = await BannerSettings.findOne({ slug: "hero" });
    if (!doc) {
      doc = await BannerSettings.create(DEFAULTS);
    }
    const slides = resolveSlidesMongo(doc);
    res.status(200).json({
      success: true,
      data: publicPayload(doc.preferFeaturedJobs, slides)
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const mergeLegacyBodyIntoFirstSlide = (first, body) => {
  const base = first || slideFromDefaults();
  const next = { ...base };
  for (const key of ALLOWED_UPDATE) {
    if (key === "preferFeaturedJobs") continue;
    if (Object.prototype.hasOwnProperty.call(body, key)) {
      next[key] = body[key];
    }
  }
  return normalizeSlide(next);
};

export const updateHeroBanner = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [rows] = await pool.query("SELECT * FROM banner_settings WHERE slug = 'hero' LIMIT 1");
      if (!rows.length) {
        await pool.query("INSERT INTO banner_settings (slug) VALUES ('hero')");
      }
      const [currentRows] = await pool.query("SELECT * FROM banner_settings WHERE slug = 'hero' LIMIT 1");
      const row = currentRows[0];
      let slides = resolveSlidesMySQL(row);
      const prefer =
        req.body.preferFeaturedJobs != null ? !!req.body.preferFeaturedJobs : !!row.prefer_featured_jobs;

      if (Array.isArray(req.body.slides)) {
        slides = ensureSlideIds(req.body.slides).slice(0, MAX_SLIDES);
      } else {
        const merged = mergeLegacyBodyIntoFirstSlide(slides[0], req.body);
        const rest = slides.slice(1);
        slides = merged ? [merged, ...rest].slice(0, MAX_SLIDES) : [...rest].slice(0, MAX_SLIDES);
      }

      const first = flattenFirstSlide(slides);
      const slidesJson = JSON.stringify(slides);
      await pool.query(
        `UPDATE banner_settings SET
          slides_json = ?,
          prefer_featured_jobs = ?,
          tagline = ?, headline = ?, subline = ?, image_url = ?,
          cta_label = ?, cta_url = ?, show_cta = ?
        WHERE slug = 'hero'`,
        [
          slidesJson,
          prefer ? 1 : 0,
          first.tagline,
          first.headline,
          first.subline || null,
          first.imageUrl || null,
          first.ctaLabel,
          first.ctaUrl,
          first.showCta ? 1 : 0
        ]
      );
      const [updated] = await pool.query("SELECT * FROM banner_settings WHERE slug = 'hero' LIMIT 1");
      const outSlides = resolveSlidesMySQL(updated[0]);
      return res.status(200).json({
        success: true,
        data: publicPayload(updated[0].prefer_featured_jobs, outSlides)
      });
    }

    let doc = await BannerSettings.findOne({ slug: "hero" });
    if (!doc) {
      doc = await BannerSettings.create(DEFAULTS);
    }

    let slides = resolveSlidesMongo(doc);
    if (Array.isArray(req.body.slides)) {
      slides = ensureSlideIds(req.body.slides).slice(0, MAX_SLIDES);
    } else {
      const merged = mergeLegacyBodyIntoFirstSlide(slides[0], req.body);
      const rest = slides.slice(1);
      slides = merged ? [merged, ...rest].slice(0, MAX_SLIDES) : [...rest].slice(0, MAX_SLIDES);
    }

    doc.slides = slides;
    if (req.body.preferFeaturedJobs != null) {
      doc.preferFeaturedJobs = !!req.body.preferFeaturedJobs;
    }
    mirrorRootFromFirstSlideMongo(doc, slides);

    if (typeof doc.ctaUrl === "string") {
      doc.ctaUrl = doc.ctaUrl.trim() || "/register";
    }
    if (typeof doc.subline === "string") {
      doc.subline = doc.subline.trim();
    }
    if (typeof doc.imageUrl === "string") {
      doc.imageUrl = doc.imageUrl.trim();
    }
    await doc.save();
    const outSlides = resolveSlidesMongo(doc);
    res.status(200).json({
      success: true,
      data: publicPayload(doc.preferFeaturedJobs, outSlides)
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const applyImageToSlides = (slides, slideId, imageUrl) => {
  let list = ensureSlideIds(slides.length ? slides : []);
  if (!list.length) {
    list = [slideFromDefaults()];
  }
  if (slideId) {
    const idx = list.findIndex((s) => s.id === slideId);
    if (idx >= 0) {
      list[idx] = { ...list[idx], imageUrl };
      return list;
    }
    if (list.length === 1 && list[0].id === "legacy") {
      list[0] = { ...list[0], id: slideId, imageUrl };
      return list;
    }
    const created = slideFromDefaults();
    created.id = slideId;
    created.imageUrl = imageUrl;
    list.push(created);
    return list;
  }
  list[0] = { ...list[0], imageUrl };
  return list;
};

export const uploadHeroBannerImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "Image file is required" });
    }
    const imageUrl = `/uploads/banners/${req.file.filename}`;
    const slideId = String(req.query.slideId || req.body.slideId || "").trim();

    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [rows] = await pool.query("SELECT * FROM banner_settings WHERE slug = 'hero' LIMIT 1");
      if (!rows.length) {
        await pool.query("INSERT INTO banner_settings (slug) VALUES ('hero')");
      }
      const [currentRows] = await pool.query("SELECT * FROM banner_settings WHERE slug = 'hero' LIMIT 1");
      const row = currentRows[0];
      const slides = applyImageToSlides(resolveSlidesMySQL(row), slideId, imageUrl);
      const first = flattenFirstSlide(slides);
      await pool.query(
        `UPDATE banner_settings SET
          slides_json = ?,
          image_url = ?,
          tagline = ?, headline = ?, subline = ?,
          cta_label = ?, cta_url = ?, show_cta = ?
        WHERE slug = 'hero'`,
        [
          JSON.stringify(slides),
          first.imageUrl || null,
          first.tagline,
          first.headline,
          first.subline || null,
          first.ctaLabel,
          first.ctaUrl,
          first.showCta ? 1 : 0
        ]
      );
      const [updated] = await pool.query("SELECT * FROM banner_settings WHERE slug = 'hero' LIMIT 1");
      const outSlides = resolveSlidesMySQL(updated[0]);
      return res.status(200).json({
        success: true,
        data: publicPayload(updated[0].prefer_featured_jobs, outSlides)
      });
    }

    let doc = await BannerSettings.findOne({ slug: "hero" });
    if (!doc) {
      doc = await BannerSettings.create(DEFAULTS);
    }
    const slides = applyImageToSlides(resolveSlidesMongo(doc), slideId, imageUrl);
    doc.slides = slides;
    mirrorRootFromFirstSlideMongo(doc, slides);
    await doc.save();
    const outSlides = resolveSlidesMongo(doc);
    return res.status(200).json({
      success: true,
      data: publicPayload(doc.preferFeaturedJobs, outSlides)
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
