import express, { Router } from "express";
import { receiveWebhook, verifyWebhook } from "../controllers/whatsappWebhook.controller.js";

const router: express.Router = Router();

router.get("/", verifyWebhook);
router.post("/", receiveWebhook);

export default router;
