import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/db';
import { SupportTrainingClient } from '../support-hub-client';

export default function SupportTrainingPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <SupportTrainingClient />
    </Suspense>
  );
}
