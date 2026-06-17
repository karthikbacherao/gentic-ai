import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { OperatorCompliancePage } from '@/components/operator/operator-shell-pages';

export default function CompliancePage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorCompliancePage />
    </Suspense>
  );
}
