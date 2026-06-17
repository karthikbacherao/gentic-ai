import { Suspense } from 'react';
import OperatorWorkflowEscalationPage from '@/components/operator/OperatorWorkflowEscalationPage';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';

export default function HumanEscalationPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorWorkflowEscalationPage />
    </Suspense>
  );
}
