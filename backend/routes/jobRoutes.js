import express from "express";
import {
  createJob,
  getJobs,
  getJob,
  applyJob,
  getApplicants,
  updateApplicationStatus,
  getRecruiterJobs,
  getSuggestedJobs,
  getFeaturedJobs,
  getTopCompanyJobs,
  getMyApplicationForJob
} from "../controllers/jobController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.route("/")
  .get(getJobs)
  .post(protect, authorize("recruiter"), createJob);

router.get("/my-jobs", protect, authorize("recruiter"), getRecruiterJobs);
router.get("/suggested", protect, authorize("candidate"), getSuggestedJobs);
router.get("/featured", getFeaturedJobs);
router.get("/top-companies", getTopCompanyJobs);

router.get("/:id/my-application", protect, authorize("candidate"), getMyApplicationForJob);

router.route("/:id")
  .get(getJob)
  .post(protect, authorize("candidate"), applyJob);

router.get("/:id/applicants", protect, authorize("recruiter"), getApplicants);
router.patch("/application/:id", protect, authorize("recruiter"), updateApplicationStatus);

export default router;
