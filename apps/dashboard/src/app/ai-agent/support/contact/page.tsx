import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/db';
import { SupportContactClient } from '../support-hub-client';

export default function SupportContactPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <SupportContactClient />
    </Suspense>
  );
}
