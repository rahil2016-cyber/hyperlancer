import express from "express";
import { register, login, getMe, syncFirebaseUser } from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/firebase-sync", syncFirebaseUser);
router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, getMe);

export default router;
