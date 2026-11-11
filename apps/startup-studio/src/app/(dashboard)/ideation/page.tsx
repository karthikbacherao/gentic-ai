import { redirect } from 'next/navigation';
import { LockedStagePage } from '@/components/dashboard/LockedStagePage';
import { IdeationSectionFlow } from '@/components/ideation/IdeationSectionFlow';
import { getSessionUser } from '@/lib/auth/session';
import { getFounderStageProgress } from '@/lib/founder-fit/progress';

export default async function IdeationPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login?next=/ideation');

  const progress = await getFounderStageProgress(user.tenantId, user.userId);
  const ideation = progress.find((row) => row.stageId === 'ideation');
  if (!ideation || ideation.status === 'locked') {
    return <LockedStagePage title="Ideation" />;
  }

  return <IdeationSectionFlow />;
}
