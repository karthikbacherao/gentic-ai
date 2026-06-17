import { Suspense } from 'react';
import OperatorPlaygroundPage from '@/components/operator/OperatorPlaygroundPage';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';

export default function PlaygroundPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorPlaygroundPage />
    </Suspense>
  );
}
