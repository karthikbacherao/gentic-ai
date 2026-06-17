import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { OperatorAnalyticsPerformancePage } from '@/components/operator/operator-shell-pages';

export default function AnalyticsPerformancePage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorAnalyticsPerformancePage />
    </Suspense>
  );
}
