import { redirect } from 'next/navigation';
import { LockedStagePage } from '@/components/dashboard/LockedStagePage';
import { HypothesisSectionFlow } from '@/components/hypothesis/HypothesisSectionFlow';
import { getSessionUser } from '@/lib/auth/session';
import { syncHypothesisUnlock } from '@/lib/hypothesis/sync-unlock';

export default async function HypothesisPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login?next=/hypothesis');

  const progress = await syncHypothesisUnlock({
    tenantId: user.tenantId,
    userId: user.userId,
  });
  const hypothesis = progress.find((row) => row.stageId === 'hypothesis');
  if (!hypothesis || hypothesis.status === 'locked') {
    return <LockedStagePage title="Prob/Solution Hypothesis" />;
  }

  return <HypothesisSectionFlow />;
}
