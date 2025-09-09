import { Suspense } from 'react';
import { HumanEscalation } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function HumanEscalationPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <HumanEscalation />
    </Suspense>
  );
} 