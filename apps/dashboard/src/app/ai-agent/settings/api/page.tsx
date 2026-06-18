import { Suspense } from 'react';
import SettingsApiClient from '../settings-api-client';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';

export default function ApiSettingsPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <SettingsApiClient />
    </Suspense>
  );
}
