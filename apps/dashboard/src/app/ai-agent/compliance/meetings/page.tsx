import { Suspense } from 'react';
import OperatorComplianceMeetingsPage from '@/components/operator/OperatorComplianceMeetingsPage';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';

export default function ComplianceMeetingsPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorComplianceMeetingsPage />
    </Suspense>
  );
}
