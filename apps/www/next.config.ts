import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@sehub/ui", "@sehub/auth", "@sehub/nta"],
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
