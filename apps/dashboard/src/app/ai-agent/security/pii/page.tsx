import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/db';
import SecurityPiiClient from '../security-pii-client';

export default function PiiPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <SecurityPiiClient />
    </Suspense>
  );
}
