import { Suspense } from 'react';
import { WorkflowBuilder } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function WorkflowBuilderPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <WorkflowBuilder />
    </Suspense>
  );
} 