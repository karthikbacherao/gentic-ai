import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/db';
import AnalyticsPerformanceClient from '../analytics-performance-client';

export default function PerformanceDashboardPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <AnalyticsPerformanceClient />
    </Suspense>
  );
}
