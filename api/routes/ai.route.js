import { Router } from "express";
import {
  aiChat,
  aiDescribe,
  aiInsights,
  aiPrice,
  aiSearch,
  aiStatus,
} from "../controllers/ai.controller.js";
import { verifyToken } from "../utils/verifyUser.js";
import { aiRateLimit } from "../utils/ai.js";

const router = Router();

router.get("/status", aiStatus);
router.post("/search", aiRateLimit(), aiSearch);
router.post("/chat", aiRateLimit(), aiChat);
router.get("/insights/:id", aiRateLimit(30), aiInsights);
router.post("/describe", verifyToken, aiRateLimit(10), aiDescribe);
router.post("/price", verifyToken, aiRateLimit(10), aiPrice);

export default router;
