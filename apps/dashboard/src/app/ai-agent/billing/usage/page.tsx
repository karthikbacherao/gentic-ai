import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/db';
import BillingUsageClient from '../billing-usage-client';

export default function UsageTrackingPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <BillingUsageClient />
    </Suspense>
  );
}
