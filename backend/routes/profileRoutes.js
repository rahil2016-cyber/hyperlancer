import express from "express";
import { getProfile, updateProfile, getMyProfile, uploadMyAvatar, uploadMyResume } from "../controllers/profileController.js";
import { protect } from "../middleware/authMiddleware.js";
import { uploadAvatarImage, uploadResumeFile } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.get("/me", protect, getMyProfile);
router.put("/me", protect, updateProfile);
router.post("/me/avatar", protect, uploadAvatarImage, uploadMyAvatar);
router.post("/me/resume", protect, uploadResumeFile, uploadMyResume);
router.get("/:userId", getProfile);

export default router;
