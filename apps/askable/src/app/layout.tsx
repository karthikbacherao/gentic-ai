import React from 'react';
import type { Metadata } from 'next';
import Script from 'next/script';
import ClientThemeProvider from '../components/ClientThemeProvider';
import { AuthProvider } from '../contexts/AuthContext';
import StructuredData from '../components/StructuredData';
import { GoogleTagManager } from '@next/third-parties/google'
import { GoogleAnalytics } from '@next/third-parties/google'

// set App GTM, GA, and Google Ads ids
const gtmId = "GTM-P6JKX3BB";
//const gaId="G-QL0BGLSCGP"; 
const gaId = "G-VERXP2E4Q5";
const gaIdSecondary = "G-CP6FGJENZR";
const googleAdsId = "AW-18270508663";
//const gaId = settings.gaId;

import { homepageMetadata } from './page-metadata';

export const metadata: Metadata = {
  ...homepageMetadata,
  keywords: [
    'AI chatbot',
    'voice AI',
    'website automation',
    'customer service AI',
    'conversational AI',
    'lead generation',
    'sales assistance',
    'FAQ automation',
    'multilingual AI',
    'business automation',
    'BFSI AI',
    'e-commerce AI',
    'travel AI',
    'real estate AI',
    'document processing',
    'product detailing',
    'customer support automation',
    'AI voice assistant',
    'AI phone agent',
    'telephony AI',
    'phone support automation',
    'website AI agent',
    '24/7 customer support',
    'automated customer service',
    'voice chatbot',
    'AI sales assistant',
  ],
  authors: [{ name: 'Gentic AI' }],
  creator: 'Gentic AI',
  publisher: 'Gentic AI',
  category: 'Technology',
  classification: 'AI Software',
  other: {
    'application-name': 'Askable',
    'apple-mobile-web-app-title': 'Askable',
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'default',
    'format-detection': 'telephone=no',
    'mobile-web-app-capable': 'yes',
    'msapplication-TileColor': '#667eea',
    'msapplication-config': '/browserconfig.xml',
    'theme-color': '#667eea',
  },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    other: [
      { rel: 'mask-icon', url: '/safari-pinned-tab.svg', color: '#667eea' },
    ],
  },
  manifest: '/site.webmanifest',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <StructuredData />
      </head>
      <body style={{ 
        margin: 0, 
        padding: 0, 
        overflowX: 'hidden',
        WebkitFontSmoothing: 'antialiased',
        MozOsxFontSmoothing: 'grayscale',
        textRendering: 'optimizeLegibility'
      }}>
        <ClientThemeProvider>
          <AuthProvider>
            {children}
          </AuthProvider>
        </ClientThemeProvider>
        {/*
          Load gtag.js once (secondary GA4), then config Ads on the same gtag.
          Do not mount multiple <GoogleAnalytics> — they share Script ids and overwrite each other.
          GTM is optional; enable only if container tags are the source of truth (avoid double-counting).
        */}
        <GoogleAnalytics gaId={gaIdSecondary} />
        <Script id="gtag-ads-config" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('config', '${googleAdsId}');
          `}
        </Script>
        {/* Optional: re-enable if GTM owns tags instead of hard-coded gtag
        <GoogleTagManager gtmId={gtmId} />
        <GoogleAnalytics gaId={gaId} />
        */}
      </body>
    </html>
  );
}


