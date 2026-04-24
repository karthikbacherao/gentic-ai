import React from 'react';
import type { Metadata } from 'next';
import AgentsPageV2 from '@/components/agents/AgentsPageV2';

export const metadata: Metadata = {
  title: 'Askable Agents',
  description: 'Browse Askable website and telephony agents with filters by channel and use case.',
};

export default function AgentsPageRoute() {
  return <AgentsPageV2 />;
}

