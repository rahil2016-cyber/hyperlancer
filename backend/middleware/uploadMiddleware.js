import fs from "fs";
import path from "path";
import multer from "multer";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const bannerUploadDir = path.join(__dirname, "..", "uploads", "banners");
const avatarUploadDir = path.join(__dirname, "..", "uploads", "avatars");
const resumeUploadDir = path.join(__dirname, "..", "uploads", "resumes");
for (const dir of [bannerUploadDir, avatarUploadDir, resumeUploadDir]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, bannerUploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase() || ".jpg";
    const safeExt = [".jpg", ".jpeg", ".png", ".webp", ".gif"].includes(ext) ? ext : ".jpg";
    cb(null, `banner-${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`);
  }
});

const fileFilter = (_req, file, cb) => {
  if ((file.mimetype || "").startsWith("image/")) return cb(null, true);
  return cb(new Error("Only image files are allowed"));
};

export const uploadBannerImage = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }
}).single("image");

const avatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, avatarUploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase() || ".jpg";
    const safeExt = [".jpg", ".jpeg", ".png", ".webp", ".gif"].includes(ext) ? ext : ".jpg";
    cb(null, `avatar-${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`);
  }
});

export const uploadAvatarImage = multer({
  storage: avatarStorage,
  fileFilter,
  limits: { fileSize: 3 * 1024 * 1024 }
}).single("image");

const resumeStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, resumeUploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase() || ".pdf";
    const safeExt = [".pdf", ".doc", ".docx"].includes(ext) ? ext : ".pdf";
    cb(null, `resume-${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`);
  }
});

const resumeFileFilter = (_req, file, cb) => {
  const mime = file.mimetype || "";
  const ok =
    mime === "application/pdf" ||
    mime === "application/msword" ||
    mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (ok) return cb(null, true);
  return cb(new Error("Only PDF or Word (.doc, .docx) files are allowed"));
};

export const uploadResumeFile = multer({
  storage: resumeStorage,
  fileFilter: resumeFileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }
}).single("resume");

