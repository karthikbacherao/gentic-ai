'use client';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { mvpLaunchCopy } from '@/cms/mvp-launch';
import type { BuildProgressDraft } from '@/lib/mvp-launch/artifacts/schemas';
import { MvpActionPage } from '@/components/mvp/MvpActionPage';

type Props = {
  progress: BuildProgressDraft;
  live: boolean;
  showTechnical?: boolean;
  onToggleTechnical?: () => void;
  onRestartBuild?: () => void;
  restarting?: boolean;
  outcomeView?: boolean;
};

export function BuildProgressSection({
  progress,
  live,
  showTechnical,
  onToggleTechnical,
  onRestartBuild,
  restarting,
  outcomeView,
}: Props) {
  const missing =
    /not found/i.test(progress.technical?.lastMessage || '') ||
    /Studio poll failed/i.test(progress.technical?.lastMessage || '');

  return (
    <Stack spacing={2} id="launchos-mvp-launch-progress">
      {missing && onRestartBuild ? (
        <Alert
          severity="warning"
          action={
            <Button color="inherit" size="small" disabled={restarting} onClick={onRestartBuild}>
              {restarting ? 'Resetting…' : mvpLaunchCopy.restartBuild}
            </Button>
          }
        >
          Studio no longer has this MVP app id (common after a Studio restart). Reset the build step
          and start again — homepage copy is kept.
        </Alert>
      ) : null}
      {live ? (
        <Alert severity="success">
          <Typography fontWeight={800} sx={{ mb: 0.5 }}>
            {mvpLaunchCopy.congratulations.mvpLive.title}
          </Typography>
          <Typography variant="body2" sx={{ mb: 1 }}>
            {mvpLaunchCopy.congratulations.mvpLive.body}
          </Typography>
          {progress.appUrl ? (
            <Link href={progress.appUrl} target="_blank" rel="noopener noreferrer">
              {mvpLaunchCopy.congratulations.mvpLive.cta}
            </Link>
          ) : null}
        </Alert>
      ) : null}

      <MvpActionPage
        title={outcomeView || live ? 'Build outcome' : 'Watch the build'}
        description="Founder milestones only — technical details stay optional."
        callToAction={live ? undefined : 'Wait until Your MVP is live, then continue.'}
      >
        <Stack spacing={1}>
          {progress.milestones.map((m) => (
            <Stack key={m.milestoneId} direction="row" spacing={1} alignItems="center">
              <Chip
                size="small"
                label={m.status}
                color={
                  m.status === 'done' ? 'success' : m.status === 'active' ? 'primary' : 'default'
                }
              />
              <Typography variant="body2" fontWeight={m.status === 'active' ? 700 : 400}>
                {m.label}
              </Typography>
            </Stack>
          ))}
        </Stack>
        {onToggleTechnical ? (
          <Button size="small" onClick={onToggleTechnical} sx={{ alignSelf: 'flex-start' }}>
            {showTechnical
              ? mvpLaunchCopy.hideTechnicalDetails
              : mvpLaunchCopy.showTechnicalDetails}
          </Button>
        ) : null}
        {showTechnical && progress.technical ? (
          <Alert severity="info">
            <Typography variant="body2">Agent: {progress.technical.agentId || '—'}</Typography>
            <Typography variant="body2">
              {progress.technical.lastMessage || 'No message'}
            </Typography>
            {progress.technical.githubUrl ? (
              <Typography variant="body2">{progress.technical.githubUrl}</Typography>
            ) : null}
          </Alert>
        ) : null}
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
      </MvpActionPage>
    </Stack>
  );
}
