import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/db';
import SupportHubClient from './support-hub-client';

export default function SupportPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <SupportHubClient />
    </Suspense>
  );
}
