import React from 'react';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import PricingPageV2 from '@/components/pricing/PricingPageV2';

const inter = Inter({ subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  title: 'Askable Pricing & ROI',
  description: 'Interactive ROI calculator, transparent usage-based pricing, and security FAQ for Askable.',
};

export default function AskablePricingPageRoute() {
  return <PricingPageV2 fontClassName={inter.className} />;
}
