import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { OperatorBillingUsagePage } from '@/components/operator/operator-shell-pages';

export default function BillingUsagePage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorBillingUsagePage />
    </Suspense>
  );
}
