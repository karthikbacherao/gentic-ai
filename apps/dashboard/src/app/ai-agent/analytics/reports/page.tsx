import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { OperatorAnalyticsReportsPage } from '@/components/operator/operator-shell-pages';

export default function AnalyticsReportsPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorAnalyticsReportsPage />
    </Suspense>
  );
}
