import type { ErrorRequestHandler, Request, RequestHandler } from "express";
import helmet from "helmet";

// Security headers. This API only serves JSON (plus the Shopping feed XML and
// the payment-return 303), so nothing it returns should ever run script or be
// framed: lock CSP down to nothing. CORP is cross-origin because the
// storefront and admin are other origins (and other sites on vercel.app).
export const securityHeaders: RequestHandler = helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'none'"],
      frameAncestors: ["'none'"],
      baseUri: ["'none'"],
      formAction: ["'none'"],
    },
  },
  crossOriginResourcePolicy: { policy: "cross-origin" },
  strictTransportSecurity: { maxAge: 31536000, includeSubDomains: true },
});

// ICICI posts these from its own hosted page (browser redirect) and its own
// servers (advice), so their Origin is never ours. Both are verified by
// secureHash instead.
const ORIGIN_CHECK_EXEMPT = new Set(["/api/orders/payment-return", "/api/orders/payment-advice"]);

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * CSRF defence in depth. Auth is a Bearer token in a header, never a cookie,
 * so a forged cross-site request has no credentials to ride on. Still, reject
 * any state-changing request whose browser-set Origin isn't one of ours.
 * Requests with no Origin (server-to-server, curl, Next's server fetches) are
 * let through: browsers always send Origin on cross-origin writes.
 */
export function rejectForeignOrigins(allowedOrigins: string[]): RequestHandler {
  const allowed = new Set(allowedOrigins);
  return (req, res, next) => {
    if (!UNSAFE_METHODS.has(req.method) || ORIGIN_CHECK_EXEMPT.has(req.path)) return next();
    const origin = req.headers.origin;
    if (!origin || allowed.has(origin)) return next();
    res.status(403).json({ error: "Forbidden origin" });
  };
}

// Keys that would act as Mongo operators or path traversal if a request value
// reached a query unvalidated (`?status[$ne]=x`, `{"mobile": {"$gt": ""}}`).
// Validation already rejects these almost everywhere; this strips them first
// so a future handler that forgets can't be injected through.
function isUnsafeKey(key: string): boolean {
  return key.startsWith("$") || key.includes(".") || key === "__proto__" || key === "constructor" || key === "prototype";
}

function stripUnsafeKeys(value: unknown, depth = 0): void {
  if (depth > 20 || value === null || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (const item of value) stripUnsafeKeys(item, depth + 1);
    return;
  }
  for (const key of Object.keys(value)) {
    if (isUnsafeKey(key)) delete (value as Record<string, unknown>)[key];
    else stripUnsafeKeys((value as Record<string, unknown>)[key], depth + 1);
  }
}

export const sanitizeMongoKeys: RequestHandler = (req: Request, _res, next) => {
  stripUnsafeKeys(req.body);
  stripUnsafeKeys(req.query);
  next();
};

// Last-resort handler: answer in JSON and never send a stack trace to the
// client (Express's default handler does outside NODE_ENV=production).
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const status = typeof err?.status === "number" ? err.status : typeof err?.statusCode === "number" ? err.statusCode : 500;

  if (res.headersSent) {
    res.end();
    return;
  }
  if (err?.type === "entity.parse.failed") {
    res.status(400).json({ error: "Malformed JSON body" });
    return;
  }
  if (err?.type === "entity.too.large") {
    res.status(413).json({ error: "Request body too large" });
    return;
  }
  if (status >= 500) console.error(`[${req.method} ${req.originalUrl}]`, err);
  res.status(status).json({ error: status >= 500 ? "Something went wrong" : (err?.message ?? "Bad request") });
};
