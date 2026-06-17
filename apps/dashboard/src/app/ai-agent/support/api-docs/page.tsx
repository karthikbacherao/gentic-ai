import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/db';
import { SupportApiDocsClient } from '../support-hub-client';

export default function SupportApiDocsPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <SupportApiDocsClient />
    </Suspense>
  );
}
