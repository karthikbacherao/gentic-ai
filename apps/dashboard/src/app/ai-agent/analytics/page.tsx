import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { OperatorAnalyticsPage } from '@/components/operator/operator-shell-pages';

export default function AnalyticsPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorAnalyticsPage />
    </Suspense>
  );
}
