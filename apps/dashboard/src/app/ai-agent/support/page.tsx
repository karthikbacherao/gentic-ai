import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { OperatorSupportPage } from '@/components/operator/operator-shell-pages';

export default function SupportPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorSupportPage />
    </Suspense>
  );
}
