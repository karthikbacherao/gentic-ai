import React from 'react';
import type { Metadata } from 'next';
import { AppTheme } from '@repo/themes/common';
import { AuthProvider } from '../contexts/AuthContext';

export const metadata: Metadata = {
  title: 'Askable - Convert Your Website Into a Talking AI Agent',
  description: 'Create an AI that knows your business and answers customer questions instantly. Turn your website into a 24/7 customer support powerhouse.',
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


