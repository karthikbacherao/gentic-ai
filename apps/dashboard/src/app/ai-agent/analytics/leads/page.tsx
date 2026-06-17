import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { OperatorAnalyticsLeadsPage } from '@/components/operator/operator-shell-pages';

export default function AnalyticsLeadsPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorAnalyticsLeadsPage />
    </Suspense>
  );
}
