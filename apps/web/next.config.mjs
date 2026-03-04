/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@ogkit/db"],
  experimental: {
    serverComponentsExternalPackages: ["bcryptjs"],
  },
};

export default nextConfig;
