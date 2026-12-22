import express, { Router } from "express";
import {
  listReviews,
  createReview,
  approveReview,
  rejectReview,
  updateReview,
  deleteReview,
} from "../controllers/adminReview.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router: express.Router = Router();

router.use(requireAuth, requireRole("admin", "superadmin"));

router.get("/", listReviews);
router.post("/", createReview);
router.patch("/:id/approve", approveReview);
router.patch("/:id/reject", rejectReview);
router.patch("/:id", updateReview);
router.delete("/:id", deleteReview);

export default router;
