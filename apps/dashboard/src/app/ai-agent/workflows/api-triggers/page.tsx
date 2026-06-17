import { Suspense } from 'react';
import OperatorApiTriggersPage from '@/components/operator/OperatorApiTriggersPage';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';

export default function ApiTriggersPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorApiTriggersPage />
    </Suspense>
  );
}
