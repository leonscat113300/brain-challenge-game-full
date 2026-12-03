import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  turbopack: {},
  webpack: (config) => {
    // keep dev-server RSS small in this 4GB sandbox
    config.cache = false;
    return config;
  },
};

export default nextConfig;
