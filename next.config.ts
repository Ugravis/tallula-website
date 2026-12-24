import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import type { NextConfig } from "next";

/** Fingerprint of the pictures and sounds, added to their addresses. */
const files = createHash("sha256");
for (const dir of ["public/media", "public/audio"]) for (const f of readdirSync(dir).sort()) files.update(f).update(readFileSync(`${dir}/${f}`));

const config: NextConfig = {
  output: "standalone",
  env: { MEDIA_VERSION: files.digest("hex").slice(0, 10) },
  poweredByHeader: false,
  agentRules: false,
  reactStrictMode: true,
  typedRoutes: false,
  // Pictures are prepared at the right sizes beforehand: the resizing endpoint stays closed
  images: { unoptimized: true },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
        ],
      },
      { source: "/(media|audio)/(.*)", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }] },
    ];
  },
};
export default config;
