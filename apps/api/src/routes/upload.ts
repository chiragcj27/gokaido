import express, { Router } from "express";
import { presignUpload } from "../controllers/upload.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { uploadLimiter } from "../middleware/rate-limit.js";

const router: express.Router = Router();

router.use(requireAuth);

router.post("/presign", uploadLimiter, presignUpload);

export default router;
