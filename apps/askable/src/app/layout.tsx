import React from 'react';
import type { Metadata } from 'next';
import { AppTheme } from '@repo/themes/common';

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
        <AppTheme>{children}</AppTheme>
      </body>
    </html>
  );
}


