import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/db';
import BillingHubClient from './billing-hub-client';

export default function BillingPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <BillingHubClient />
    </Suspense>
  );
}
