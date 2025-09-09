import { Suspense } from 'react';
import { BillingOverview } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function BillingPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <BillingOverview />
    </Suspense>
  );
} 