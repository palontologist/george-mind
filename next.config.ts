import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    agentUpgrade: "security",
  },
  turbopack: {
    resolveAlias: {
      three: "./node_modules/three",
    },
  },
};

export default nextConfig;
