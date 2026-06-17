import { Suspense } from 'react';
import OperatorWorkflowLogicPage from '@/components/operator/OperatorWorkflowLogicPage';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';

export default function ConditionalLogicPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorWorkflowLogicPage />
    </Suspense>
  );
}
