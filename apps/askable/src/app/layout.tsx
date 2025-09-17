import React from 'react';
import type { Metadata } from 'next';
import { AppTheme } from '@repo/themes/common';
import { AuthProvider } from '../contexts/AuthContext';

export const metadata: Metadata = {
  title: 'Askable',
  description: 'Simple website agent builder chat experience',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <AppTheme>
          <AuthProvider>
            {children}
          </AuthProvider>
        </AppTheme>
      </body>
    </html>
  );
}


