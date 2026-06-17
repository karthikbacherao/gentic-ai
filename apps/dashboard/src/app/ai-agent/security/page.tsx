import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/db';
import SecurityHubClient from './security-hub-client';

export default function SecurityPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <SecurityHubClient />
    </Suspense>
  );
}
