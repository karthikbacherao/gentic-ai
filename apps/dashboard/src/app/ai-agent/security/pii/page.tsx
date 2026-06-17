import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { OperatorSecurityPiiPage } from '@/components/operator/operator-shell-pages';

export default function SecurityPiiPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorSecurityPiiPage />
    </Suspense>
  );
}
