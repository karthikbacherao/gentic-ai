import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import { redirect } from 'next/navigation';
import { LockedStagePage } from '@/components/dashboard/LockedStagePage';
import { ideationCopy } from '@/cms/ideation';
import { getSessionUser } from '@/lib/auth/session';
import { syncMarketResearchUnlock } from '@/lib/market-research/sync-unlock';
import { getFact } from '@/lib/workspace-memory/facts';

export default async function ValidationPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login?next=/validation');

  const progress = await syncMarketResearchUnlock({
    tenantId: user.tenantId,
    userId: user.userId,
  });
  const validation = progress.find((row) => row.stageId === 'validation');
  if (!validation || validation.status === 'locked') {
    return <LockedStagePage title="Validation" />;
  }

  const interviewFact = await getFact(
    user.tenantId,
    user.userId,
    'gate.phase3.interview_target',
  );
  const interviewTarget =
    typeof interviewFact?.value === 'number'
      ? interviewFact.value
      : typeof interviewFact?.value === 'string' && Number.isFinite(Number(interviewFact.value))
        ? Number(interviewFact.value)
        : null;

  const statusLabel = validation.status === 'complete' ? 'complete' : 'active';

  return (
    <>
      <Typography variant="h4" fontWeight={800} gutterBottom>
        Validation
      </Typography>
      <Alert severity="success" sx={{ mb: 2 }}>
        Phase 3 Market Research is locked and Validation is {statusLabel}. Interview planning and
        evidence capture land in a later build.
      </Alert>
      {interviewTarget != null ? (
        <Typography color="text.secondary">
          {ideationCopy.interviewTargetLabel}: {interviewTarget}
        </Typography>
      ) : (
        <Typography color="text.secondary">
          Your problem hypotheses are ready. Validation workspace tools will appear here.
        </Typography>
      )}
    </>
  );
}
