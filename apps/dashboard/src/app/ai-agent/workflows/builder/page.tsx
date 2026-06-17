import { Suspense } from 'react';
import OperatorWorkflowBuilderPage from '@/components/operator/OperatorWorkflowBuilderPage';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';

export default function WorkflowBuilderPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorWorkflowBuilderPage />
    </Suspense>
  );
}
