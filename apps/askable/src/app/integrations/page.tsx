import React from 'react';
import type { Metadata } from 'next';
import IntegrationsPageV2 from '@/components/integrations/IntegrationsPageV2';

export const metadata: Metadata = {
  title: 'Askable Integrations',
  description: 'Explore Askable CRM and calendar integrations by industry.',
};

export default function IntegrationsPageRoute() {
  return <IntegrationsPageV2 />;
}

