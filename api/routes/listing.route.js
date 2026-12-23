import { Router } from "express";
import {
  createListing,
  deleteListing,
  getListing,
  updateListing,
  getListings,
  getSimilarListings,
  getListingStats,
} from "../controllers/listing.controller.js";
import { verifyToken } from "../utils/verifyUser.js";
const router = Router();

router.post("/create", verifyToken, createListing);
router.delete("/delete/:id", verifyToken, deleteListing);
router.post("/update/:id", verifyToken, updateListing);
router.get("/stats", getListingStats);
router.get("/similar/:id", getSimilarListings);
router.get("/get/:id", getListing);
router.get("/get", getListings);

export default router;
