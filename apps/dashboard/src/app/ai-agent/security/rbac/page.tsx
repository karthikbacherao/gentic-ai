import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { OperatorSecurityRbacPage } from '@/components/operator/operator-shell-pages';

export default function SecurityRbacPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorSecurityRbacPage />
    </Suspense>
  );
}
