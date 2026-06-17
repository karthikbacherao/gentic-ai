import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { OperatorBillingPage } from '@/components/operator/operator-shell-pages';

export default function BillingPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorBillingPage />
    </Suspense>
  );
}
