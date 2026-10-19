import React from 'react';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import PricingPageV2 from '@/components/pricing/PricingPageV2';
import { createAskablePageMetadata } from '@/lib/utils/seo';

const inter = Inter({ subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = createAskablePageMetadata({
  title: 'Askable Pricing & ROI',
  description:
    'From 1¢ per minute. Starter and Build at 2¢/min, Scale at 1¢/min — plus transparent base plans, ROI calculator, and security FAQ for Askable.',
  pathName: '/pricing',
}).metadata;

export default function AskablePricingPageRoute() {
  return <PricingPageV2 fontClassName={inter.className} />;
}
