import * as React from 'react';
import type { Metadata } from 'next';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v15-appRouter';
import CssBaseline from '@mui/material/CssBaseline';
import localFont from 'next/font/local';
import { GoogleMeasurementTags } from '@/components/analytics/GoogleMeasurementTags';
import { StructuredData } from '@/components/seo/StructuredData';
import { createLaunchOsMetadata } from '@/lib/seo/metadata';
import { ThemeProvider } from '@/theme';

// Self-hosted fonts — next/font/google fails in Docker/Cloud Build when fonts.googleapis.com is unreachable.
const sora = localFont({
  src: [
    { path: '../fonts/sora-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/sora-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: '../fonts/sora-latin-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-sora',
  display: 'swap',
});

const dmSans = localFont({
  src: [
    { path: '../fonts/dm-sans-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/dm-sans-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/dm-sans-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: '../fonts/dm-sans-latin-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-dm-sans',
  display: 'swap',
});

export const metadata: Metadata = createLaunchOsMetadata();

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sora.variable} ${dmSans.variable}`}>
      <head>
        {/* beforeInteractive gtag must live under <head> for Ads tag diagnostics / view-source */}
        <GoogleMeasurementTags />
      </head>
      <body>
        <StructuredData />
        <AppRouterCacheProvider options={{ enableCssLayer: true }}>
          <ThemeProvider>
            <CssBaseline />
            {children}
          </ThemeProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
