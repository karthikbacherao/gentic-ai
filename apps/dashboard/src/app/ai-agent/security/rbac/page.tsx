import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/db';
import SettingsTeamClient from '../../settings/settings-team-client';

export default function RBACPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <SettingsTeamClient />
    </Suspense>
  );
}
