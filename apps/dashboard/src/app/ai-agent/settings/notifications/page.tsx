import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import SettingsNotificationsClient from '../settings-notifications-client';

export default function NotificationsSettingsPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <SettingsNotificationsClient />
    </Suspense>
  );
}
