import React from 'react';
import type { Metadata } from 'next';
import IntegrationsPageV2 from '@/components/integrations/IntegrationsPageV2';
import { createAskablePageMetadata } from '@/lib/utils/seo';

export const metadata: Metadata = createAskablePageMetadata({
  title: 'Askable Integrations',
  description: 'Explore Askable CRM and calendar integrations by industry.',
  pathName: '/integrations',
}).metadata;

export default function IntegrationsPageRoute() {
  return <IntegrationsPageV2 />;
}

