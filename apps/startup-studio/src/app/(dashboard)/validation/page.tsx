import { redirect } from 'next/navigation';
import { LockedStagePage } from '@/components/dashboard/LockedStagePage';
import { ProblemValidationSectionFlow } from '@/components/problem-validation/ProblemValidationSectionFlow';
import { getSessionUser } from '@/lib/auth/session';
import { syncValidationUnlock } from '@/lib/problem-validation/sync-unlock';

export default async function ValidationPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login?next=/validation');

  const progress = await syncValidationUnlock({
    tenantId: user.tenantId,
    userId: user.userId,
  });
  const validation = progress.find((row) => row.stageId === 'validation');
  if (!validation || validation.status === 'locked') {
    return <LockedStagePage title="Problem Validation" />;
  }

  return <ProblemValidationSectionFlow />;
}
