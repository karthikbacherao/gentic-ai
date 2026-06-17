import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/db';
import AnalyticsLeadsClient from '../analytics-leads-client';

export default function LeadMetricsPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <AnalyticsLeadsClient />
    </Suspense>
  );
}
