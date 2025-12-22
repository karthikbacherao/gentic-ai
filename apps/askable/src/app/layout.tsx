import React from 'react';
import type { Metadata } from 'next';
import ClientThemeProvider from '../components/ClientThemeProvider';
import { AuthProvider } from '../contexts/AuthContext';
import StructuredData from '../components/StructuredData';
import { GoogleTagManager } from '@next/third-parties/google'
import { GoogleAnalytics } from '@next/third-parties/google'

// set App GTM and GA id
const gtmId="GTM-P6JKX3BB";
//const gaId="G-QL0BGLSCGP"; 
const gaId="G-VERXP2E4Q5";
//const gaId = settings.gaId;

export const metadata: Metadata = {
  title: 'Askable - Convert Your Website Into a Talking AI Agent',
  description: 'Add an intelligent AI voice channel to your website that understands your business, speaks multiple languages, and converts visitors into customers 24/7. Perfect for BFSI, E-commerce, Travel, and Real Estate industries.',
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
    'customer support automation'
  ],
  authors: [{ name: 'Gentic AI' }],
  creator: 'Gentic AI',
  publisher: 'Gentic AI',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://askable.gentic.in',
    siteName: 'Askable',
    title: 'Askable - Convert Your Website Into a Talking AI Agent',
    description: 'Add an intelligent AI voice channel to your website that understands your business, speaks multiple languages, and converts visitors into customers 24/7. Perfect for BFSI, E-commerce, Travel, and Real Estate industries.',
    images: [
      {
        url: 'https://askable.gentic.in/og-image.svg',
        width: 1200,
        height: 630,
        alt: 'Askable - Intelligent Voice AI for Your Website',
        type: 'image/svg+xml',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@GenticAI',
    creator: '@GenticAI',
    title: 'Askable - Convert Your Website Into a Talking AI Agent',
    description: 'Add an intelligent AI voice channel to your website that understands your business, speaks multiple languages, and converts visitors into customers 24/7.',
    images: ['https://askable.gentic.in/twitter-card.svg'],
  },
  alternates: {
    //canonical: 'https://askable.gentic.in',
  },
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
				<GoogleTagManager gtmId={gtmId} />
      	<GoogleAnalytics gaId={gaId} />
      </body>
    </html>
  );
}


