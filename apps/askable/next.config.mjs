/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  transpilePackages: ['@repo/lib', '@repo/ui', '@repo/themes'],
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
        value: 'microphone=(), camera=(), geolocation=()',
      },
    ];

    // CSP header for widget scripts
    const widgetCSP = "script-src 'self'; connect-src 'self' wss://*.gentic.in wss://generativelanguage.googleapis.com https://generativelanguage.googleapis.com; media-src 'self'; frame-ancestors 'none';";

    return [
      // Global security headers for all routes
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      // Widget files - CSP headers + cache control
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
          ...securityHeaders,
        ],
      },
    ];
  },
};

export default nextConfig;


