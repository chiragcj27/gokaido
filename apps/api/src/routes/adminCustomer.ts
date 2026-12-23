import express, { Router } from "express";
import {
  createRewardAdjustment,
  exportCustomers,
  getCustomer,
  listCustomerRewardTransactions,
  listCustomers,
} from "../controllers/adminCustomer.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router: express.Router = Router();

router.use(requireAuth, requireRole("admin", "superadmin"));

router.get("/", listCustomers);
router.get("/export", exportCustomers);
router.get("/:id", getCustomer);
router.get("/:id/reward-transactions", listCustomerRewardTransactions);
router.post("/:id/reward-adjustments", createRewardAdjustment);

export default router;
