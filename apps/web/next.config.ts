import os from "os";
import path from "path";
import type { NextConfig } from "next";

// This machine's LAN IPv4 addresses, so a phone on the same Wi-Fi can open the
// dev server (http://<lan-ip>:3000) — Next blocks dev-only resources such as
// the hot-reload socket for origins not listed here. Dev-only; no effect on
// production builds.
const lanHosts = Object.values(os.networkInterfaces())
  .flat()
  .filter((i): i is os.NetworkInterfaceInfo => !!i && i.family === "IPv4" && !i.internal)
  .map((i) => i.address);

// Public storefront URL for canonicals, JSON-LD and the legal pages. Set
// NEXT_PUBLIC_SITE_URL to the real domain at launch; until then Vercel builds
// use the project's production address rather than falling back to localhost.
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

// Security headers on every page. No script-src CSP: Next's inline bootstrap
// scripts would need per-request nonces, which makes every page dynamic and
// loses the fetch cache the PDP/collections rely on. What's here still blocks
// clickjacking, plugin content, <base> hijacking and off-site form posts.
const isProd = process.env.NODE_ENV === "production";
const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: [
      "frame-ancestors 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      ...(isProd ? ["upgrade-insecure-requests"] : []),
    ].join("; "),
  },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  ...(isProd ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }] : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  env: { NEXT_PUBLIC_SITE_URL: siteUrl },
  allowedDevOrigins: lanHosts,
  outputFileTracingRoot: path.join(__dirname, "../.."),
  images: {
    // On Vercel, every resized variant counts against the plan's Image
    // Optimization quota; once it's used up, uncached images return 402. So
    // Vercel builds serve the original files. Self-hosted builds (EC2, the
    // real production target) still optimize, since that's free on our own
    // server. `VERCEL` is set automatically at build time on Vercel.
    unoptimized: !!process.env.VERCEL,
    // Next 16 requires every quality value actually used by an <Image> to be
    // declared here — 75 is next/image's own default (used wherever no
    // `quality` prop is passed, e.g. Hero's background), 70 is Footer.tsx's
    // explicit choice.
    qualities: [70, 75],
    // Product/review media is uploaded to the public prefix of the S3 bucket by the API.
    remotePatterns: [
      {
        protocol: "https",
        hostname: `${process.env.AWS_S3_BUCKET ?? "gokaido-web-storage"}.s3.${process.env.AWS_REGION ?? "ap-south-1"}.amazonaws.com`,
        pathname: "/public/**",
      },
    ],
  },
  webpack: (config) => {
    config.watchOptions = {
      ...config.watchOptions,
      ignored: ["**/node_modules/**", "**/.git/**", "**/.next/**", "**/.turbo/**"],
    };
    return config;
  },
};

export default nextConfig;
