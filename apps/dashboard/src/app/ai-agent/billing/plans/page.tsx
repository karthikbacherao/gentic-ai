import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { OperatorBillingPlansPage } from '@/components/operator/operator-shell-pages';

export default function BillingPlansPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorBillingPlansPage />
    </Suspense>
  );
}
