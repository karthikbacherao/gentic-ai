import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/db';
import SettingsTeamClient from '../settings-team-client';

export default function TeamSettingsPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <SettingsTeamClient />
    </Suspense>
  );
}
