import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import { redirect } from 'next/navigation';
import { LockedStagePage } from '@/components/dashboard/LockedStagePage';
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

  return (
    <>
      <Typography variant="h4" fontWeight={800} gutterBottom>
        Ideation
      </Typography>
      <Alert severity="success" sx={{ mb: 2 }}>
        Founder Fit Phase 1 is locked and Ideation is unlocked. Problem mapping and market sizing land in a later build.
      </Alert>
      <Typography color="text.secondary">
        Placeholder workspace for Ideation. Your Phase 2 search boundary and disqualified paths are available via workspace memory (`gate.*` / `fmf.*`).
      </Typography>
    </>
  );
}
