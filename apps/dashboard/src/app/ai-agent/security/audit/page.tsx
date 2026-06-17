import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { OperatorSecurityAuditPage } from '@/components/operator/operator-shell-pages';

export default function SecurityAuditPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorSecurityAuditPage />
    </Suspense>
  );
}
