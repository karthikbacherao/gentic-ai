/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@repo/database'],
  serverExternalPackages: ['@repo/lib'],
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
