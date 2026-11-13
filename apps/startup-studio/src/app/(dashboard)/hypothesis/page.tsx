import { redirect } from 'next/navigation';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import { LockedStagePage } from '@/components/dashboard/LockedStagePage';
import { getSessionUser } from '@/lib/auth/session';
import { syncValidationUnlock } from '@/lib/problem-validation/sync-unlock';

export default async function HypothesisPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login?next=/hypothesis');

  const progress = await syncValidationUnlock({
    tenantId: user.tenantId,
    userId: user.userId,
  });
  const hypothesis = progress.find((row) => row.stageId === 'hypothesis');
  if (!hypothesis || hypothesis.status === 'locked') {
    return <LockedStagePage title="Hypothesis" />;
  }

  return (
    <>
      <Typography variant="h4" fontWeight={800} gutterBottom>
        Hypothesis
      </Typography>
      <Alert severity="success" sx={{ mb: 2 }}>
        Phase 4 Problem Validation is locked. Lean Canvas workspace lands in a later build.
      </Alert>
      <Typography color="text.secondary">
        Your validated beachheads and JTBD friction map are ready for Problem/Solution Hypothesis.
      </Typography>
    </>
  );
}
