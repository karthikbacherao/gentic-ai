import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { OperatorSupportContactPage } from '@/components/operator/operator-shell-pages';

export default function SupportContactPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorSupportContactPage />
    </Suspense>
  );
}
