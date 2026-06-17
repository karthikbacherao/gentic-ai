import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { OperatorSupportHelpPage } from '@/components/operator/operator-shell-pages';

export default function SupportHelpPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorSupportHelpPage />
    </Suspense>
  );
}
