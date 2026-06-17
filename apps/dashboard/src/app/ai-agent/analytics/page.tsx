import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/db';
import AnalyticsHubClient from './analytics-hub-client';

export default function AnalyticsPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <AnalyticsHubClient />
    </Suspense>
  );
}
