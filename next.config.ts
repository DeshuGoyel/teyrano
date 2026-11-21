import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "*.vercel.run",
    "preview-check.vercel.run",
    "preview-check.vercel.run:3000",
  ],
};

export default nextConfig;
