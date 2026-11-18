import { redirect } from 'next/navigation';
import { LockedStagePage } from '@/components/dashboard/LockedStagePage';
import { MvpLaunchSectionFlow } from '@/components/mvp-launch/MvpLaunchSectionFlow';
import { getSessionUser } from '@/lib/auth/session';
import { getFounderStageProgress } from '@/lib/founder-fit/progress';

export default async function MvpLaunchPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login?next=/mvp-launch');

  // Layout already ran syncMvpLaunchUnlock — avoid a second full unlock chain.
  const progress = await getFounderStageProgress(user.tenantId, user.userId);
  const stage = progress.find((row) => row.stageId === 'mvp_launch');
  if (!stage || stage.status === 'locked') {
    return <LockedStagePage title="MVP Launch" />;
  }

  return <MvpLaunchSectionFlow />;
}
