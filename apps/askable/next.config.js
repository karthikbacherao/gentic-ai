/** @type {import('next').NextConfig} */
const path = require('path');
const { PrismaPlugin } = require('@prisma/nextjs-monorepo-workaround-plugin')

const nextConfig = {
  eslint: {
    // Flat config (eslint.config.mjs) is incompatible with Next's ESLint runner; use .eslintrc.json for `npm run lint`.
    ignoreDuringBuilds: true,
  },
  transpilePackages: ['@repo/ui', '@repo/themes', '@repo/database', '@repo/integrations'],
	serverExternalPackages: [
    '@prisma/client',
    '@repo/lib',
    '@google-cloud/secret-manager',
  ],
	// This is required for monorepos in Next 15 to find the binaries (app and root node_modules)
	// This tells Next.js to look at the monorepo root for binaries
  outputFileTracingRoot: path.join(__dirname, '../../'),
  // This forces the inclusion of the Prisma engine binary in the build
  outputFileTracingIncludes: {
    '/api/**/*': [
      '../../packages/database/generated/client/*.node',
    ],
  },
	webpack: (config, { isServer }) => {
    // Resolve @/ to src/ (ensures Docker/turbo prune builds resolve aliases)
    config.resolve.alias = {
      ...config.resolve.alias,
      '@': path.resolve(__dirname, 'src'),
    };
    // @repo/integrations uses TypeScript ESM paths (*.js → *.ts); required with transpilePackages
    config.resolve.extensionAlias = {
      '.js': ['.ts', '.tsx', '.js'],
      '.mjs': ['.mts', '.mjs'],
      '.cjs': ['.cts', '.cjs'],
    };
    if (isServer) {
      // Prisma engine binary fix for Next.js 15 ESM
      config.plugins = [...config.plugins, new PrismaPlugin()];
      config.externals.push('@prisma/client');
    }
    return config;
  },
  async redirects() {
    const base = '/wealth-management/happyinvestor-in';
    return [
      {
        source: '/customer-service-demo/onboarding',
        destination: `${base}/onboarding`,
        permanent: true,
      },
      {
        source: '/customer-service-demo/portfolio',
        destination: `${base}/portfolio`,
        permanent: true,
      },
      {
        source: '/customer-service-demo/performance',
        destination: `${base}/portfolio?tab=performance`,
        permanent: true,
      },
      {
        source: '/customer-service-demo/risk',
        destination: `${base}/portfolio?tab=risk`,
        permanent: true,
      },
      {
        source: '/customer-service-demo/transactions',
        destination: `${base}/portfolio?tab=transactions`,
        permanent: true,
      },
      {
        source: '/customer-service-demo/tickets',
        destination: `${base}/portfolio?tab=tickets`,
        permanent: true,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.public.blob.vercel-storage.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'public.blob.vercel-storage.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'askable.gentic.in',
        pathname: '/**',
      },
    ],
  },
  async headers() {
    // Security headers for all routes
    const securityHeaders = [
      {
        key: 'X-Content-Type-Options',
        value: 'nosniff',
      },
      {
        key: 'X-Frame-Options',
        value: 'DENY',
      },
      {
        key: 'Referrer-Policy',
        value: 'strict-origin-when-cross-origin',
      },
      {
        key: 'Permissions-Policy',
        value: 'microphone=*, camera=*, display-capture=*, geolocation=()',
      },
    ];

    // CSP header for widget scripts
    const widgetCSP = "script-src 'self'; connect-src 'self' wss://*.gentic.in wss://generativelanguage.googleapis.com https://generativelanguage.googleapis.com; media-src 'self'; frame-ancestors 'none';";

    // CORS headers for widget scripts (required for SRI validation on cross-origin requests)
    const corsHeaders = [
      {
        key: 'Access-Control-Allow-Origin',
        value: '*',
      },
      {
        key: 'Access-Control-Allow-Methods',
        value: 'GET, OPTIONS',
      },
      {
        key: 'Access-Control-Allow-Headers',
        value: 'Content-Type',
      },
    ];

    return [
      // Global security headers for all routes
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      // Prevent indexing for technical crawl files
      {
        source: '/robots.txt',
        headers: [
          {
            key: 'X-Robots-Tag',
            value: 'noindex',
          },
        ],
      },
      {
        source: '/sitemap.xml',
        headers: [
          {
            key: 'X-Robots-Tag',
            value: 'noindex',
          },
        ],
      },
      // Widget files - CSP headers + cache control + CORS headers
			{
        source: '/versions/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: widgetCSP,
          },
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, must-revalidate',
          },
          ...corsHeaders,
          ...securityHeaders,
        ],
      },
      {
        source: '/askable-ws.js',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: widgetCSP,
          },
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, must-revalidate',
          },
          ...corsHeaders,
          ...securityHeaders,
        ],
      },
			{
        source: '/askable-ws-multi.js',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: widgetCSP,
          },
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, must-revalidate',
          },
          ...corsHeaders,
          ...securityHeaders,
        ],
      },

      {
        source: '/askable.js',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: widgetCSP,
          },
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, must-revalidate',
          },
          ...corsHeaders,
          ...securityHeaders,
        ],
      },
      {
        source: '/askable-native.js',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: widgetCSP,
          },
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, must-revalidate',
          },
          ...corsHeaders,
          ...securityHeaders,
        ],
      },
      {
        source: '/askable-live.js',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: widgetCSP,
          },
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, must-revalidate',
          },
          ...corsHeaders,
          ...securityHeaders,
        ],
      },
      {
        source: '/widget.js',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: widgetCSP,
          },
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, must-revalidate',
          },
          ...corsHeaders,
          ...securityHeaders,
        ],
      },
      {
        source: '/audio-processor.js',
        headers: [
          {
            key: 'Content-Type',
            value: 'application/javascript',
          },
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
          ...corsHeaders,
          ...securityHeaders,
        ],
      },
      {
        source: '/versions/dev/audio-processor.js',
        headers: [
          {
            key: 'Content-Type',
            value: 'application/javascript',
          },
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
          ...corsHeaders,
          ...securityHeaders,
        ],
      },
			{
        source: '/versions/release-latest/audio-processor.js',
        headers: [
          {
            key: 'Content-Type',
            value: 'application/javascript',
          },
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
          ...corsHeaders,
          ...securityHeaders,
        ],
      },
    ];
  },
};

module.exports = nextConfig;

