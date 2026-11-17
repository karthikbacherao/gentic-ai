import { redirect } from 'next/navigation';
import { LockedStagePage } from '@/components/dashboard/LockedStagePage';
import { MvpSectionFlow } from '@/components/mvp/MvpSectionFlow';
import { getSessionUser } from '@/lib/auth/session';
import { syncMvpUnlock } from '@/lib/mvp/sync-unlock';

export default async function MvpPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login?next=/mvp');

  const progress = await syncMvpUnlock({
    tenantId: user.tenantId,
    userId: user.userId,
  });
  const mvp = progress.find((row) => row.stageId === 'mvp');
  if (!mvp || mvp.status === 'locked') {
    return <LockedStagePage title="MVP Scoping & PRD" />;
  }

  return <MvpSectionFlow />;
}
