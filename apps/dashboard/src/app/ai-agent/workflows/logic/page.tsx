import { Suspense } from 'react';
import { ConditionalLogic } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function ConditionalLogicPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <ConditionalLogic />
    </Suspense>
  );
} 