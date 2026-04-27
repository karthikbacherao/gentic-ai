import React from 'react';
import type { Metadata } from 'next';
import AgentsPageV2 from '@/components/agents/AgentsPageV2';
import { createAskablePageMetadata } from '@/lib/utils/seo';

export const metadata: Metadata = createAskablePageMetadata({
  title: 'Askable Agents',
  description: 'Browse Askable website and telephony agents with filters by channel and use case.',
  pathName: '/agents',
}).metadata;

export default function AgentsPageRoute() {
  return <AgentsPageV2 />;
}

