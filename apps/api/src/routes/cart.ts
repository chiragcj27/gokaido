import express, { Router } from "express";
import {
  getCart,
  addItem,
  updateItemQuantity,
  removeItem,
  clearCart,
  mergeGuestCart,
  applyCoupon,
  quoteCoupon,
  removeCoupon,
  syncCart,
  getSavedCart,
} from "../controllers/cart.controller.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { couponApplyLimiter } from "../middleware/rate-limit.js";

const router: express.Router = Router();

router.use(optionalAuth);

router.get("/", getCart);
router.put("/", requireAuth, syncCart);
router.get("/saved", requireAuth, getSavedCart);
router.post("/items", addItem);
router.patch("/items/:productId/:variantSku", updateItemQuantity);
router.delete("/items/:productId/:variantSku", removeItem);
router.delete("/", clearCart);
router.post("/merge", requireAuth, mergeGuestCart);
router.post("/coupon/quote", couponApplyLimiter, quoteCoupon);
router.post("/coupon", couponApplyLimiter, applyCoupon);
router.delete("/coupon", removeCoupon);

export default router;
