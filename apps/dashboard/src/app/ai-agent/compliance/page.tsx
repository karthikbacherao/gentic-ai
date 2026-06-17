import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/db';
import ComplianceHubClient from './compliance-hub-client';

export default function CompliancePage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <ComplianceHubClient />
    </Suspense>
  );
}
