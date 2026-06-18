import { Suspense } from 'react';
import OperatorWorkflowStatusPage from '@/components/operator/OperatorWorkflowStatusPage';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';

export default function WorkflowStatusPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorWorkflowStatusPage />
    </Suspense>
  );
}
