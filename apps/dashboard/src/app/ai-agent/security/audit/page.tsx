import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/db';
import SecurityAuditClient from '../security-audit-client';

export default function AuditPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <SecurityAuditClient />
    </Suspense>
  );
}
