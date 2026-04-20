import express from "express";
import rateLimit from "express-rate-limit";
import { postCareerRoadmap } from "../controllers/careerRoadmapController.js";
import { postProfileSummary } from "../controllers/profileSummaryController.js";
import { postInterviewPrep } from "../controllers/interviewPrepController.js";

const router = express.Router();

const roadmapLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many roadmap requests. Try again in a few minutes." }
});

const summaryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many AI summary requests. Try again in a few minutes." }
});

const interviewLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many interview prep requests. Try again in a few minutes." }
});

router.post("/career-roadmap", roadmapLimiter, postCareerRoadmap);
router.post("/profile-summary", summaryLimiter, postProfileSummary);
router.post("/interview-prep", interviewLimiter, postInterviewPrep);

export default router;
