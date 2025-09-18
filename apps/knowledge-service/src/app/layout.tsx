/* eslint-disable react/no-unknown-property */
import React from 'react';
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AppTheme } from '@repo/themes/common';
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Theme is provided by AppTheme from @repo/themes/common

export const metadata: Metadata = {
  title: "Knowledge Service",
  description: "AI-powered knowledge indexing and search service",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <AppTheme>{children as any}</AppTheme>
      </body>
    </html>
  );
}
