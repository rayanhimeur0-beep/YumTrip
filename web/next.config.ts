import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    ...(process.env.AMPLIFY_BACKEND_URL
      ? { AMPLIFY_BACKEND_URL: process.env.AMPLIFY_BACKEND_URL }
      : {}),
    ...(process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY
      ? { AMPLIFY_BACKEND_PUBLISHABLE_KEY: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY }
      : {}),
  },
  async redirects() {
    return [{ source: "/", destination: "/fr", permanent: false }];
  },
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
