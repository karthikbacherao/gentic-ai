import { Suspense } from 'react';
import { Settings } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function SettingsPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <Settings />
    </Suspense>
  );
} 