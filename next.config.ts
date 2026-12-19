import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // localhost and 127.0.0.1 are separate origins. Dev assets and HMR from
  // either host must be allowed or the other tab reloads in a loop.
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  devIndicators: false,
  // Let the server-rendered intro paint without a blocking CSS round trip.
  experimental: { inlineCss: true },
  async headers() {
    return [
      {
        source: "/covers/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/photos/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      },
    ];
  },
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
