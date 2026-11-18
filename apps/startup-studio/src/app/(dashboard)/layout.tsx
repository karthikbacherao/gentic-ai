import * as React from 'react';
import { redirect } from 'next/navigation';
import { LaunchOsShell } from '@/components/dashboard/LaunchOsShell';
import { getSessionUser } from '@/lib/auth/session';
import { syncMvpLaunchUnlock } from '@/lib/mvp-launch/sync-unlock';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login?next=/founder-fit');
  }

  // Full unlock chain: … → Pretotyping → MVP Scoping → MVP Launch.
  const progress = await syncMvpLaunchUnlock({
    tenantId: user.tenantId,
    userId: user.userId,
  });
  const stageStatusById = Object.fromEntries(
    progress.map((row) => [row.stageId, row.status as 'locked' | 'active' | 'complete']),
  );

  return (
    <LaunchOsShell user={user} stageStatusById={stageStatusById}>
      {children}
    </LaunchOsShell>
  );
}
