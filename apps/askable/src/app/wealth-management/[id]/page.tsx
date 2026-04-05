import React from 'react';
import { WealthManagementOnboardingView } from '../WealthManagementOnboardingView';
import { requireWealthManagementDemoId } from '@/lib/wealth-management-demo';

type PageProps = {
  params: Promise<{ id: string }>;
};

/** Homepage: same onboarding dashboard + tabs as `/onboarding`. */
export default async function WealthManagementDemoIndexPage({ params }: PageProps) {
  const { id } = await params;
  requireWealthManagementDemoId(id);
  return <WealthManagementOnboardingView demoId={id} />;
}
