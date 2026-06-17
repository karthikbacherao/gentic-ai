import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/db';
import { SupportHelpClient } from '../support-hub-client';

export default function SupportHelpPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <SupportHelpClient />
    </Suspense>
  );
}
