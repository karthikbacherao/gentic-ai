import * as React from 'react';
import { redirect } from 'next/navigation';
import { LaunchOsShell } from '@/components/dashboard/LaunchOsShell';
import { getSessionUser } from '@/lib/auth/session';
import { syncMvpUnlock } from '@/lib/mvp/sync-unlock';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login?next=/founder-fit');
  }

  // Full unlock chain: Ideation → MR → Validation → Hypothesis → Pretotyping → MVP.
  const progress = await syncMvpUnlock({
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
