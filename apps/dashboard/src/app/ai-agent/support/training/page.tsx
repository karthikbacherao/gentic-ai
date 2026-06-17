import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { OperatorSupportTrainingPage } from '@/components/operator/operator-shell-pages';

export default function SupportTrainingPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorSupportTrainingPage />
    </Suspense>
  );
}
