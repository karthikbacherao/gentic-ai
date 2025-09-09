import { Suspense } from 'react';
import { Integrations } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function IntegrationsPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <Integrations />
    </Suspense>
  );
} 