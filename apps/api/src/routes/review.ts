import express, { Router } from "express";
import {
  listProductReviews,
  createReview,
  toggleHelpful,
  getReviewEligibility,
  listOrderReviewables,
} from "../controllers/review.controller.js";
import { requireAuth } from "../middleware/auth.js";

const router: express.Router = Router();

router.get("/", listProductReviews);
router.get("/eligibility", requireAuth, getReviewEligibility);
router.get("/order/:orderId", requireAuth, listOrderReviewables);
router.post("/", requireAuth, createReview);
router.post("/:id/helpful", requireAuth, toggleHelpful);

export default router;
