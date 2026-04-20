import express from "express";
import { 
  getCompanies, 
  getCompanyById,
  verifyCompany, 
  updateSubscription, 
  getStats,
  getPlatformActivity
} from "../controllers/adminController.js";
import { updateHeroBanner, uploadHeroBannerImage } from "../controllers/bannerController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { uploadBannerImage } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.use(protect);
router.use(authorize("admin"));

router.get("/companies", getCompanies);
router.get("/companies/:id", getCompanyById);
router.put("/verify/:id", verifyCompany);
router.put("/subscription/:id", updateSubscription);
router.get("/stats", getStats);
router.get("/activity", getPlatformActivity);
router.put("/banner", updateHeroBanner);
router.post("/banner/upload", uploadBannerImage, uploadHeroBannerImage);

export default router;
