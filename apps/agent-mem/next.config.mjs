/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@repo/lib'],
  eslint: {
    // Flat ESLint vs next/core-web-vitals option drift in this repo; run `npm run lint` when aligned.
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
