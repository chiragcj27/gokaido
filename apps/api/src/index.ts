import "dotenv/config";
import express, { type Express } from "express";
// Routes rejected promises from async handlers to the error handler; without
// it, a throw in any async controller is an unhandled rejection, which
// crashes Node 22 (and the whole API with it).
import "express-async-errors";
import cors from "cors";
import { connectDB } from "@gokaido/database";
import authRouter from "./routes/auth.js";
import productRouter from "./routes/product.js";
import categoryRouter from "./routes/category.js";
import subcategoryRouter from "./routes/subcategory.js";
import colorRouter from "./routes/color.js";
import collectionRouter from "./routes/collection.js";
import cartRouter from "./routes/cart.js";
import addressRouter from "./routes/address.js";
import couponRouter from "./routes/coupon.js";
import feedRouter from "./routes/feed.js";
import userRouter from "./routes/user.js";
import orderRouter from "./routes/order.js";
import adminOrderRouter from "./routes/adminOrder.js";
import reviewRouter from "./routes/review.js";
import adminReviewRouter from "./routes/adminReview.js";
import uploadRouter from "./routes/upload.js";
import assetRouter from "./routes/asset.js";
import homepageSettingsRouter from "./routes/homepageSettings.js";
import storeRouter from "./routes/store.js";
import eventRouter from "./routes/event.js";
import blogRouter from "./routes/blog.js";
import reelRouter from "./routes/reel.js";
import franchiseEnquiryRouter from "./routes/franchiseEnquiry.js";
import adminFranchiseEnquiryRouter from "./routes/adminFranchiseEnquiry.js";
import adminDashboardRouter from "./routes/adminDashboard.js";
import adminCustomerRouter from "./routes/adminCustomer.js";
import rewardsRouter from "./routes/rewards.js";
import whatsappWebhookRouter from "./routes/whatsappWebhook.js";
import { startCartReminderSweep } from "./services/cartReminders.js";
import { startRewardExpirySweep } from "./services/rewards.js";
import { errorHandler, rejectForeignOrigins, sanitizeMongoKeys, securityHeaders } from "./middleware/security.js";
import { writeLimiter } from "./middleware/rate-limit.js";

const app: Express = express();

// Trust proxy — needed for rate limiters to read the real IP behind the load
// balancer. Set before any middleware that reads req.ip.
app.set("trust proxy", 1);

app.use(securityHeaders);

// The storefront and admin portal are separate origins from this API (even
// in dev — different ports), so every real request is cross-origin.
const allowedOrigins = (
  process.env.CORS_ORIGINS ??
    "http://localhost:3000,http://localhost:3002,https://gokaido-web.vercel.app,https://gokaido-admin.vercel.app"
)
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.use(rejectForeignOrigins(allowedOrigins));
app.use(
  express.json({
    limit: "1mb",
    // Meta signs the exact bytes it sent, so keep them for the webhook's check.
    verify: (req, _res, buf) => {
      if (req.url?.startsWith("/api/webhooks/whatsapp")) (req as { rawBody?: Buffer }).rawBody = buf;
    },
  })
);
app.use(sanitizeMongoKeys);
app.use("/api", writeLimiter);

// Serverless (Vercel) never runs the boot-time connect below, so connect on
// demand; connectDB is a no-op once connected.
app.use(async (_req, res, next) => {
  if (!process.env.VERCEL) return next();
  try {
    await connectDB(process.env.MONGODB_URI ?? "");
    next();
  } catch (err) {
    console.error("Failed to connect to MongoDB:", err);
    res.status(503).json({ error: "Database unavailable" });
  }
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/products", productRouter);
app.use("/api/categories", categoryRouter);
app.use("/api/subcategories", subcategoryRouter);
app.use("/api/colors", colorRouter);
app.use("/api/collections", collectionRouter);
app.use("/api/cart", cartRouter);
app.use("/api/addresses", addressRouter);
app.use("/api/coupons", couponRouter);
app.use("/api/feeds", feedRouter);
app.use("/api/users", userRouter);
app.use("/api/orders", orderRouter);
app.use("/api/admin/orders", adminOrderRouter);
app.use("/api/reviews", reviewRouter);
app.use("/api/admin/reviews", adminReviewRouter);
app.use("/api/uploads", uploadRouter);
app.use("/api/assets", assetRouter);
app.use("/api/homepage-settings", homepageSettingsRouter);
app.use("/api/stores", storeRouter);
app.use("/api/events", eventRouter);
app.use("/api/blog-posts", blogRouter);
app.use("/api/reels", reelRouter);
app.use("/api/franchise-enquiries", franchiseEnquiryRouter);
app.use("/api/admin/franchise-enquiries", adminFranchiseEnquiryRouter);
app.use("/api/admin/dashboard", adminDashboardRouter);
app.use("/api/admin/customers", adminCustomerRouter);
app.use("/api/rewards", rewardsRouter);
app.use("/api/webhooks/whatsapp", whatsappWebhookRouter);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Not found" });
});
app.use(errorHandler);

const mongoUri = process.env.MONGODB_URI;

export default app;

if (!process.env.VERCEL) {
  const port = Number(process.env.PORT) || 3001;

  if (!mongoUri) {
    console.error("MONGODB_URI is not set");
    process.exit(1);
  }

  connectDB(mongoUri)
    .then(() => {
      console.log("Connected to MongoDB");
      startRewardExpirySweep();
      startCartReminderSweep();
      app.listen(port, () => {
        console.log(`API running on http://localhost:${port}`);
      });
    })
    .catch((err: unknown) => {
      console.error("Failed to connect to MongoDB:", err);
      process.exit(1);
    });
}
