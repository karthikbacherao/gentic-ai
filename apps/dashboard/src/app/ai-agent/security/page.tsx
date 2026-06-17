import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { OperatorSecurityPage } from '@/components/operator/operator-shell-pages';

export default function SecurityPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorSecurityPage />
    </Suspense>
  );
}
