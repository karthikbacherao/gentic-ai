import { Suspense } from 'react';
import { Security } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function SecurityPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <Security />
    </Suspense>
  );
} 