import type { NextConfig } from "next";
import { legacyRedirects } from "./src/lib/seo/legacy-redirects";

/**
 * Product photos come from the API's image storage: S3 behind CloudFront
 * (MEDIA_BASE_URL) in production, Cloudinary for older images, and the API's
 * own /uploads folder in development. Only these hosts may be optimized by
 * next/image.
 */
const apiOrigin = new URL(process.env.API_BASE_URL || "http://localhost:3000/api/v1");
const apiIsLocal = ["localhost", "127.0.0.1"].includes(apiOrigin.hostname);
const mediaOrigin = process.env.MEDIA_BASE_URL ? new URL(process.env.MEDIA_BASE_URL) : null;

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Guessed policy, contact and sign-in addresses (/privacy-policy, /login…) → the real page.
  redirects: async () => legacyRedirects,
  // The end-to-end tests build into their own folder (NEXT_DIST_DIR=.next-e2e), so a
  // test build never rewrites the files a running `next dev` is using (2026-11-07:
  // "Failed to load chunk" and "Jest worker encountered 2 child process exceptions").
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // `next dev` only: other devices on the LAN (phones, teammates' laptops)
  // that may load dev assets and hot reload. Comma-separated hosts or IPs.
  allowedDevOrigins: (process.env.DEV_ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  // Link previews are drawn on the server with the brand fonts and logo, which
  // it reads from disk: ship those files with every server route that may draw one.
  outputFileTracingIncludes: {
    "/**/opengraph-image*": ["./assets/fonts/**/*", "./public/images/logo.png"],
  },
  experimental: {
    serverActions: {
      // Review photos: up to 3 of 5 MB each, plus the form's own bytes.
      bodySizeLimit: "16mb",
    },
  },
  images: {
    // Phone speed (2026-12-09): AVIF where the browser takes it (about 40% smaller than WebP
    // at the same look, compared side by side), WebP otherwise; the banners at 80, not 90.
    formats: ["image/avif", "image/webp"],
    qualities: [75, 80],
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com", pathname: "/**" },
      ...(mediaOrigin
        ? [
            {
              protocol: mediaOrigin.protocol.replace(":", "") as "http" | "https",
              hostname: mediaOrigin.hostname,
              port: mediaOrigin.port,
              pathname: "/**",
            },
          ]
        : []),
      {
        protocol: apiOrigin.protocol.replace(":", "") as "http" | "https",
        hostname: apiOrigin.hostname,
        port: apiOrigin.port,
        pathname: "/uploads/**",
      },
    ],
    // Only when the API (and its /uploads) runs on this machine: in development,
    // or a local production build with ALLOW_LOCAL_IMAGES=true. Never on a real
    // server, where it would let the optimizer reach private addresses.
    dangerouslyAllowLocalIP:
      apiIsLocal &&
      (process.env.NODE_ENV !== "production" || process.env.ALLOW_LOCAL_IMAGES === "true"),
  },
};

export default nextConfig;
