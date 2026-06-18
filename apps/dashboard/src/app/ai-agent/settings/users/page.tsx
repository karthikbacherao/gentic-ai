import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import SettingsTeamClient from '../settings-team-client';

export default function UsersSettingsPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <SettingsTeamClient />
    </Suspense>
  );
}
