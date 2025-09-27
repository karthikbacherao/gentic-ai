/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  transpilePackages: ['@repo/lib', '@repo/ui', '@repo/themes']
};

export default nextConfig;


