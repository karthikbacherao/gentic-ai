import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@repo/ui', '@repo/themes', '@repo/database', '@repo/integrations'],
  outputFileTracingRoot: path.join(__dirname, '../../'),
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      '@': path.resolve(__dirname, 'src'),
    };
    // @repo/integrations uses TypeScript ESM paths (*.js → *.ts)
    config.resolve.extensionAlias = {
      '.js': ['.ts', '.tsx', '.js'],
      '.mjs': ['.mts', '.mjs'],
      '.cjs': ['.cts', '.cjs'],
    };
    return config;
  },
  async redirects() {
    return [
      { source: '/gentic', destination: '/', permanent: false },
      { source: '/gentic/:path*', destination: '/:path*', permanent: false },
      { source: '/askable', destination: '/', permanent: false },
      { source: '/askable/:path*', destination: '/:path*', permanent: false },
      { source: '/ai-agent', destination: '/', permanent: false },
      { source: '/ai-agent/agents', destination: '/agents', permanent: false },
      { source: '/ai-agent/create-agent', destination: '/agents/create', permanent: false },
      { source: '/ai-agent/templates', destination: '/agents/templates', permanent: false },
      { source: '/ai-agent/knowledge', destination: '/knowledge', permanent: false },
      { source: '/ai-agent/knowledge/:path*', destination: '/knowledge/:path*', permanent: false },
      { source: '/ai-agent/preview', destination: '/playground', permanent: false },
      { source: '/ai-agent/integrations', destination: '/integrations', permanent: false },
      { source: '/ai-agent/integrations/:path*', destination: '/integrations/:path*', permanent: false },
      { source: '/ai-agent/settings', destination: '/settings', permanent: false },
      { source: '/ai-agent/settings/:path*', destination: '/settings/:path*', permanent: false },
      { source: '/ai-agent/workflows', destination: '/workflows', permanent: false },
      { source: '/ai-agent/workflows/:path*', destination: '/workflows/:path*', permanent: false },
      { source: '/ai-agent/analytics', destination: '/analytics', permanent: false },
      { source: '/ai-agent/analytics/:path*', destination: '/analytics/:path*', permanent: false },
      { source: '/ai-agent/security', destination: '/security', permanent: false },
      { source: '/ai-agent/security/:path*', destination: '/security/:path*', permanent: false },
      { source: '/ai-agent/compliance', destination: '/compliance', permanent: false },
      { source: '/ai-agent/compliance/:path*', destination: '/compliance/:path*', permanent: false },
      { source: '/ai-agent/billing', destination: '/billing', permanent: false },
      { source: '/ai-agent/billing/:path*', destination: '/billing/:path*', permanent: false },
      { source: '/ai-agent/support', destination: '/support', permanent: false },
      { source: '/ai-agent/support/:path*', destination: '/support/:path*', permanent: false },
      { source: '/schedules', destination: '/workflows/schedules', permanent: false },
      { source: '/schedules/:path*', destination: '/workflows/schedules', permanent: false },
      { source: '/skills', destination: '/agents/skills', permanent: false },
      { source: '/skills/:path*', destination: '/agents/skills', permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: '/playground',
        headers: [
          {
            key: 'Permissions-Policy',
            value: 'microphone=*, camera=*, display-capture=*',
          },
        ],
      },
      {
        source: '/playground/:path*',
        headers: [
          {
            key: 'Permissions-Policy',
            value: 'microphone=*, camera=*, display-capture=*',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
