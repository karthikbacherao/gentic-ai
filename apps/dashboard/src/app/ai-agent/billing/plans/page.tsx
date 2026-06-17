import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/db';
import BillingPlansClient from '../billing-plans-client';

export default function BillingPlansPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <BillingPlansClient />
    </Suspense>
  );
}
