'use client';

import Alert from '@mui/material/Alert';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { mvpLaunchCopy } from '@/cms/mvp-launch';
import { MvpActionPage } from '@/components/mvp/MvpActionPage';

export type MeasureSnapshot = {
  urls: { homepage?: string; signup?: string; login?: string };
  funnelSummary: {
    views: number;
    signups: number;
    logins: number;
  };
  retention: {
    day14Rate: number | null;
    day30Rate: number | null;
    targetMin: number;
    targetStretch: number;
  };
  locked?: boolean;
};

type Props = {
  measure: MeasureSnapshot;
  outcomeView?: boolean;
};

function pct(rate: number | null): string {
  if (rate == null) return '—';
  return `${Math.round(rate * 100)}%`;
}

export function LaunchMeasureSection({ measure, outcomeView }: Props) {
  return (
    <Stack spacing={2} id="launchos-mvp-launch-measure">
      {measure.locked || outcomeView ? (
        <Alert severity="success">
          <Typography fontWeight={800}>
            {mvpLaunchCopy.congratulations.baselineLocked.title}
          </Typography>
          <Typography variant="body2">
            {mvpLaunchCopy.congratulations.baselineLocked.body}
          </Typography>
        </Alert>
      ) : null}

      <MvpActionPage
        title="Soft-launch readiness"
        description="URLs, early usage, and retention targets for your beachhead cohort."
        callToAction={
          measure.locked ? undefined : 'Review charts, then lock the soft-launch baseline.'
        }
      >
        <Stack spacing={1}>
          <Typography variant="subtitle2" fontWeight={700}>
            URLs
          </Typography>
          {measure.urls.homepage ? (
            <Link href={measure.urls.homepage} target="_blank" rel="noopener noreferrer">
              Homepage
            </Link>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Homepage URL pending
            </Typography>
          )}
          {measure.urls.signup ? (
            <Typography variant="body2">Signup: {measure.urls.signup}</Typography>
          ) : null}
          {measure.urls.login ? (
            <Typography variant="body2">Login: {measure.urls.login}</Typography>
          ) : null}
        </Stack>

        <Stack spacing={0.5}>
          <Typography variant="subtitle2" fontWeight={700}>
            Usage (homepage)
          </Typography>
          <Typography variant="body2">Views: {measure.funnelSummary.views}</Typography>
          <Typography variant="body2">Signups: {measure.funnelSummary.signups}</Typography>
          <Typography variant="body2">Logins: {measure.funnelSummary.logins}</Typography>
        </Stack>

        <Stack spacing={0.5}>
          <Typography variant="subtitle2" fontWeight={700}>
            Retention targets
          </Typography>
          <Typography variant="body2">
            Day-14: {pct(measure.retention.day14Rate)} (target{' '}
            {Math.round(measure.retention.targetMin * 100)}–
            {Math.round(measure.retention.targetStretch * 100)}%)
          </Typography>
          <Typography variant="body2">
            Day-30: {pct(measure.retention.day30Rate)} (stretch ≥
            {Math.round(measure.retention.targetMin * 100)}%)
          </Typography>
        </Stack>

        <Alert severity="info">
          Cohort invites and live charts land next — baseline lock is available once the MVP is
          live so you can celebrate and keep tracking.
        </Alert>
      </MvpActionPage>
    </Stack>
  );
}
