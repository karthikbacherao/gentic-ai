import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import SettingsBrandingClient from '../settings-branding-client';

export default function BrandingSettingsPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <SettingsBrandingClient />
    </Suspense>
  );
}
