import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import type { Request } from "express";

// Keyed by mobile number so limit applies per-phone, not per-IP
export const otpSendLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 3,
  keyGenerator: (req: Request) =>
    (req.body?.mobile as string | undefined) ?? ipKeyGenerator(req.ip ?? ""),
  message: { error: "Too many OTP requests. Please wait 10 minutes." },
  standardHeaders: true,
  legacyHeaders: false,
});

export const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  keyGenerator: (req: Request) =>
    (req.body?.mobile as string | undefined) ?? ipKeyGenerator(req.ip ?? ""),
  message: { error: "Too many failed attempts. Please wait 15 minutes." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Keyed by email so limit applies per-account, not per-IP
export const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  keyGenerator: (req: Request) =>
    (req.body?.email as string | undefined)?.toLowerCase() ?? ipKeyGenerator(req.ip ?? ""),
  message: { error: "Too many failed login attempts. Please wait 15 minutes." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Public enquiry forms (franchise sign-up) — per IP, enough for a genuine retry, not for spam.
export const enquiryLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  keyGenerator: (req: Request) => ipKeyGenerator(req.ip ?? ""),
  message: { error: "Too many submissions. Please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Product search — each new query can cost an OpenAI call (embedding, and an
// LLM parse for long ones), so cap per IP. Generous for a human typing; plain
// listings without `search` aren't counted.
export const searchLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  skip: (req: Request) => !req.query.search,
  keyGenerator: (req: Request) => ipKeyGenerator(req.ip ?? ""),
  message: { error: "Too many searches. Please slow down." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Search-as-you-type suggestions — no OpenAI cost, but fires on every pause in
// typing, so a looser cap than full searches.
export const suggestLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  keyGenerator: (req: Request) => ipKeyGenerator(req.ip ?? ""),
  message: { error: "Too many requests. Please slow down." },
  standardHeaders: true,
  legacyHeaders: false,
});

function ipLimiter(windowMs: number, max: number, error: string, skip?: (req: Request) => boolean) {
  return rateLimit({
    windowMs,
    max,
    skip,
    keyGenerator: (req: Request) => ipKeyGenerator(req.ip ?? ""),
    message: { error },
    standardHeaders: true,
    legacyHeaders: false,
  });
}

// Catch-all for state-changing requests (POST/PUT/PATCH/DELETE), per IP.
// Reads aren't counted: the storefront's server-side page fetches all come
// from one server IP and would trip a per-IP read limit. ICICI's callbacks
// and Meta's WhatsApp webhook are skipped (their servers, many events; both
// are signature-checked). Generous enough for an admin
// working through a catalogue.
const WRITE_LIMIT_EXEMPT = new Set(["/orders/payment-return", "/orders/payment-advice", "/webhooks/whatsapp"]);
export const writeLimiter = ipLimiter(
  5 * 60 * 1000,
  300,
  "Too many requests. Please slow down.",
  (req) => ["GET", "HEAD", "OPTIONS"].includes(req.method) || WRITE_LIMIT_EXEMPT.has(req.path)
);

// otpSendLimiter is per phone; this caps one IP texting many different
// numbers (each SMS is paid for).
export const otpSendIpLimiter = ipLimiter(60 * 60 * 1000, 10, "Too many OTP requests. Please try again later.");

// Registration (needs a fresh OTP token anyway) and token refresh.
export const authIpLimiter = ipLimiter(15 * 60 * 1000, 30, "Too many attempts. Please wait a few minutes.");

// Coupon quote/apply — stops guessing codes. Only failures count: a valid code
// is re-quoted every time the bag changes.
export const couponApplyLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 15,
  skipSuccessfulRequests: true,
  keyGenerator: (req: Request) => ipKeyGenerator(req.ip ?? ""),
  message: { error: "Too many coupon attempts. Please wait 10 minutes." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Orders (each one reserves stock and calls ICICI) and payment retries.
export const orderLimiter = ipLimiter(10 * 60 * 1000, 20, "Too many orders. Please wait a few minutes.");

// Review submission.
export const reviewLimiter = ipLimiter(60 * 60 * 1000, 20, "Too many reviews. Please try again later.");

// Upload presigns (signed-in only; admins upload many product photos at once).
export const uploadLimiter = ipLimiter(10 * 60 * 1000, 200, "Too many uploads. Please wait a few minutes.");
