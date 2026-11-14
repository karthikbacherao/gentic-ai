import { redirect } from 'next/navigation';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import { LockedStagePage } from '@/components/dashboard/LockedStagePage';
import { getSessionUser } from '@/lib/auth/session';
import { syncHypothesisUnlock } from '@/lib/hypothesis/sync-unlock';

export default async function PretotypingPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login?next=/pretotyping');

  const progress = await syncHypothesisUnlock({
    tenantId: user.tenantId,
    userId: user.userId,
  });
  const pretotyping = progress.find((row) => row.stageId === 'pretotyping');
  if (!pretotyping || pretotyping.status === 'locked') {
    return <LockedStagePage title="Pretotyping" />;
  }

  return (
    <>
      <Typography variant="h4" fontWeight={800} gutterBottom>
        Pretotyping
      </Typography>
      <Alert severity="success" sx={{ mb: 2 }}>
        Phase 5 Hypothesis is locked. Landing page / fake-door workspace lands in Phase 6.
      </Alert>
      <Typography color="text.secondary">
        Your XYZ hypothesis, Lean Canvas (or alternate business pathway), and Top 3 RATs are ready
        for Customer Validation.
      </Typography>
    </>
  );
}
