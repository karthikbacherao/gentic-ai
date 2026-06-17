import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { OperatorSupportApiDocsPage } from '@/components/operator/operator-shell-pages';

export default function SupportApiDocsPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorSupportApiDocsPage />
    </Suspense>
  );
}
