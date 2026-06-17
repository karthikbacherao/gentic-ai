import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { OperatorBillingHistoryPage } from '@/components/operator/operator-shell-pages';

export default function BillingHistoryPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorBillingHistoryPage />
    </Suspense>
  );
}
