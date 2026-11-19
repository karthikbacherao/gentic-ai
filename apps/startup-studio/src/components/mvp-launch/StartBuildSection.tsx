'use client';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { mvpLaunchCopy } from '@/cms/mvp-launch';
import type { HomepageCopyDraft, MvpBuildDraft } from '@/lib/mvp-launch/artifacts/schemas';
import { MvpActionPage } from '@/components/mvp/MvpActionPage';

type Props = {
  homepage: HomepageCopyDraft;
  build: MvpBuildDraft;
  outcomeView?: boolean;
  onRestartBuild?: () => void;
  restarting?: boolean;
};

export function StartBuildSection({
  homepage,
  build,
  outcomeView,
  onRestartBuild,
  restarting,
}: Props) {
  const started = build.processStep === 'started';

  if (outcomeView || started) {
    return (
      <Stack spacing={2}>
        <Alert severity="success">
          Build started{build.dryRun ? ' (dry-run)' : ''}. Studio project{' '}
          <strong>{build.studioProjectId}</strong>
          {build.pgSchema ? ` · schema ${build.pgSchema}` : ''}.
        </Alert>
        <Typography variant="body2" color="text.secondary">
          Continue to Build progress to watch milestones and celebrate when the MVP is live.
        </Typography>
        {onRestartBuild && !outcomeView ? (
          <Button
            size="small"
            variant="outlined"
            color="inherit"
            disabled={restarting}
            onClick={onRestartBuild}
            sx={{ alignSelf: 'flex-start' }}
          >
            {restarting ? 'Resetting…' : mvpLaunchCopy.restartBuild}
          </Button>
        ) : null}
      </Stack>
    );
  }

  const dryRun = build.dryRun !== false;

  return (
    <MvpActionPage
      title="Confirm the build brief"
      description="We will send your locked homepage and PRD to Gentic Studio, skip the questionnaire, and provision a tenant-isolated schema."
      callToAction="Review the summary, then Start MVP build."
    >
      <Alert severity={dryRun ? 'info' : 'success'}>
        {dryRun ? mvpLaunchCopy.dryRunHint : mvpLaunchCopy.liveStudioHint}
      </Alert>
      <Stack spacing={1}>
        <Typography variant="subtitle2" fontWeight={700}>
          {homepage.releaseName}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {homepage.sections.length} homepage sections · Final CTA:{' '}
          {homepage.sections.some((s) => s.kind === 'final_cta') ? 'yes' : 'missing'}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Mode: {dryRun ? 'dry-run' : 'live Studio'}
        </Typography>
      </Stack>
    </MvpActionPage>
  );
}
