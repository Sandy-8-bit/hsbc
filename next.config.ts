import type { NextConfig } from "next";
const config: NextConfig = {
  experimental: { agentFeedback: true },
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};
export default config;
