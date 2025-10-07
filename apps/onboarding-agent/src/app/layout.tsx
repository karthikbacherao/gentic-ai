import React from 'react';
import type { Metadata } from 'next';
import { AppTheme } from '@repo/themes/common';
import { AuthProvider } from '../contexts/AuthContext';

export const metadata: Metadata = {
  title: 'Onboarding Agent - AI-Powered Customer Onboarding',
  description: 'Create custom AI-powered onboarding agents with voice interaction and dynamic visual guidance. Perfect for small and medium businesses.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0, overflowX: 'hidden' }}>
        <AppTheme>
          <AuthProvider>
            {children}
          </AuthProvider>
        </AppTheme>
      </body>
    </html>
  );
}


