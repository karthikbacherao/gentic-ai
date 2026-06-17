import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/db';
import BillingHistoryClient from '../billing-history-client';

export default function BillingHistoryPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <BillingHistoryClient />
    </Suspense>
  );
}
