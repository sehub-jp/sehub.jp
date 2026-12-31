import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@sehub/ui", "@sehub/auth"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // 他のサイトの中(iframe)に出さない。リンク元を送らない。
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
