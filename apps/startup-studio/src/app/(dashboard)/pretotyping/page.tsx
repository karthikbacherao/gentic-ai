import { redirect } from 'next/navigation';
import { LockedStagePage } from '@/components/dashboard/LockedStagePage';
import { PretotypingSectionFlow } from '@/components/pretotyping/PretotypingSectionFlow';
import { getSessionUser } from '@/lib/auth/session';
import { syncPretotypingUnlock } from '@/lib/pretotyping/sync-unlock';

export default async function PretotypingPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login?next=/pretotyping');

  const progress = await syncPretotypingUnlock({
    tenantId: user.tenantId,
    userId: user.userId,
  });
  const pretotyping = progress.find((row) => row.stageId === 'pretotyping');
  if (!pretotyping || pretotyping.status === 'locked') {
    return <LockedStagePage title="Customer Validation" />;
  }

  return <PretotypingSectionFlow />;
}
