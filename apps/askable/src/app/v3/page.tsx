import React from 'react';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import HomepageV3 from '@/components/homepage-v3/HomepageV3';

const inter = Inter({ subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  title: 'Askable — Give your website a voice',
  description:
    'Autonomous voice agents for support, booking, and sales. Sub-second latency demo and instant callback.',
};

export default function AskableHomepageV3Page() {
  return <HomepageV3 fontClassName={inter.className} />;
}
