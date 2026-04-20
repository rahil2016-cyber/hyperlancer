import express from "express";
import {
  accessConversation,
  fetchConversations,
  sendMessage,
  allMessages
} from "../controllers/chatController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.route("/").post(protect, accessConversation);
router.route("/").get(protect, fetchConversations);
router.route("/message").post(protect, sendMessage);
router.route("/:conversationId").get(protect, allMessages);

export default router;
