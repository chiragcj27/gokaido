import express, { Router } from "express";
import {
  updateProfile,
  getWishlist,
  getWishlistIds,
  addToWishlist,
  removeFromWishlist,
  getReferralDashboard,
  getRewardTransactions,
  getRewards,
} from "../controllers/user.controller.js";
import { requireAuth } from "../middleware/auth.js";

const router: express.Router = Router();

router.use(requireAuth);

router.patch("/me", updateProfile);
router.get("/me/wishlist", getWishlist);
router.get("/me/wishlist/ids", getWishlistIds);
router.post("/me/wishlist/:productId", addToWishlist);
router.delete("/me/wishlist/:productId", removeFromWishlist);
router.get("/me/referrals", getReferralDashboard);
router.get("/me/rewards", getRewards);
router.get("/me/reward-transactions", getRewardTransactions);

export default router;
