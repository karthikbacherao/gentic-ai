import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/db';
import AnalyticsReportsClient from '../analytics-reports-client';

export default function ReportsPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <AnalyticsReportsClient />
    </Suspense>
  );
}
