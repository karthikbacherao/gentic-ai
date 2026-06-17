import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/db';
import SettingsGeneralClient from '../settings-general-client';

export default function GeneralSettingsPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <SettingsGeneralClient />
    </Suspense>
  );
}
