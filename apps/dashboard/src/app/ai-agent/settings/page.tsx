import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import SettingsHubClient from './settings-hub-client';

export default function SettingsPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <SettingsHubClient />
    </Suspense>
  );
}
