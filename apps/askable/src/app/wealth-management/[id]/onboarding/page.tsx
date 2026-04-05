import React from 'react';
import { WealthManagementOnboardingView } from '../../WealthManagementOnboardingView';
import { requireWealthManagementDemoId } from '@/lib/wealth-management-demo';

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function WealthManagementOnboardingPage({ params }: PageProps) {
  const { id } = await params;
  requireWealthManagementDemoId(id);
  return <WealthManagementOnboardingView demoId={id} />;
}
