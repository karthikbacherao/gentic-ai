import { Suspense } from 'react';
import { Support } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function SupportPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <Support />
    </Suspense>
  );
} 