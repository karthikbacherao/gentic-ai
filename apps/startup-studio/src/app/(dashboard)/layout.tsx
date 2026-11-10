import * as React from 'react';
import { redirect } from 'next/navigation';
import { LaunchOsShell } from '@/components/dashboard/LaunchOsShell';
import { getSessionUser } from '@/lib/auth/session';
import { getFounderStageProgress } from '@/lib/founder-fit/progress';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login?next=/founder-fit');
  }

  const progress = await getFounderStageProgress(user.tenantId, user.userId);
  const stageStatusById = Object.fromEntries(
    progress.map((row) => [row.stageId, row.status as 'locked' | 'active' | 'complete']),
  );

  return (
    <LaunchOsShell user={user} stageStatusById={stageStatusById}>
      {children}
    </LaunchOsShell>
  );
}
