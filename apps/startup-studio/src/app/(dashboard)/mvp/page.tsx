import { redirect } from 'next/navigation';
import { LockedStagePage } from '@/components/dashboard/LockedStagePage';
import { MvpSectionFlow } from '@/components/mvp/MvpSectionFlow';
import { getSessionUser } from '@/lib/auth/session';
import { getFounderStageProgress } from '@/lib/founder-fit/progress';

export default async function MvpPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login?next=/mvp');

  // Layout already ran syncMvpLaunchUnlock — do not re-run the full unlock chain here.
  const progress = await getFounderStageProgress(user.tenantId, user.userId);
  const mvp = progress.find((row) => row.stageId === 'mvp');
  if (!mvp || mvp.status === 'locked') {
    return <LockedStagePage title="MVP Scoping & PRD" />;
  }

  return <MvpSectionFlow />;
}
