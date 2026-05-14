/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@repo/database', '@repo/lib'],
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
