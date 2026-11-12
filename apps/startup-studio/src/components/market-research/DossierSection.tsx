'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { marketResearchCopy, marketResearchIds } from '@/cms/market-research';
import { KeyValueList } from '@/components/dashboard/diagnosis/KeyValueList';
import { ConfidenceBarsChart } from '@/components/market-research/charts/ConfidenceBarsChart';
import { MarketTrajectoryChart } from '@/components/market-research/charts/MarketTrajectoryChart';
import { PorterRadarChart } from '@/components/market-research/charts/PorterRadarChart';
import type { DossierDraft } from '@/lib/market-research/artifacts/dossier-schema';

type JobStatus =
  | 'idle'
  | 'queued'
  | 'running'
  | 'extracting'
  | 'succeeded'
  | 'failed'
  | string;

type Props = {
  value: DossierDraft;
  locked: boolean;
  jobStatus: JobStatus;
  jobError?: string | null;
  running: boolean;
  onRun: () => void;
  onLock: () => void;
  onBack: () => void;
};

function money(n?: number | null) {
  if (n == null) return '—';
  return `$${n.toLocaleString('en-US')}`;
}

export function DossierSection({
  value,
  locked,
  jobStatus,
  jobError,
  running,
  onRun,
  onLock,
  onBack,
}: Props) {
  const ids = marketResearchIds.section('secondary');
  const macro = value.quantitative?.macroSize;
  const accounts = value.quantitative?.accountDemographics;
  const budget = value.quantitative?.budgetPricing;
  const qual = value.qualitative;
  const hasDossier = Boolean(macro || accounts || (value.variableConfidence || []).length);
  const busy = running || jobStatus === 'running' || jobStatus === 'extracting' || jobStatus === 'queued';

  const overview = [
    {
      id: ids.field('overall-confidence'),
      label: 'Overall confidence',
      value:
        value.overallConfidencePct != null ? `${value.overallConfidencePct}%` : '—',
    },
    {
      id: ids.field('macro-baseline'),
      label: 'Macro baseline',
      value: money(macro?.baselineValueUsd),
    },
    {
      id: ids.field('cagr'),
      label: 'CAGR',
      value: macro?.cagrPct != null ? `${macro.cagrPct}%` : '—',
    },
    {
      id: ids.field('accounts'),
      label: 'Total accounts',
      value: accounts?.totalAccounts != null ? accounts.totalAccounts.toLocaleString('en-US') : '—',
    },
    {
      id: ids.field('incumbent-acv'),
      label: 'Incumbent ACV',
      value: money(budget?.incumbentAcvUsd),
    },
    {
      id: ids.field('status-quo'),
      label: 'Status-quo annual cost',
      value: money(budget?.statusQuoAnnualCostUsd),
    },
  ];

  return (
    <Stack id={ids.form} spacing={2.5}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} flexWrap="wrap">
        <Typography variant="h5" fontWeight={700}>
          Secondary Intelligence Dossier
        </Typography>
        <Chip
          id={ids.field('job-status')}
          size="small"
          label={locked ? 'LOCKED' : busy ? `Research: ${jobStatus}` : hasDossier ? 'Draft ready' : 'Not started'}
          color={locked ? 'success' : busy ? 'warning' : hasDossier ? 'primary' : 'default'}
        />
      </Stack>

      <Typography variant="body2" color="text.secondary">
        {marketResearchCopy.secondaryHelp}
      </Typography>

      {busy ? <LinearProgress id={ids.field('progress')} /> : null}
      {jobError ? (
        <Alert severity="error" id={ids.field('job-error')}>
          {jobError}
        </Alert>
      ) : null}

      {!hasDossier && !busy ? (
        <Alert severity="info">{marketResearchCopy.secondaryEmptyState}</Alert>
      ) : null}

      {hasDossier ? (
        <>
          <KeyValueList id={ids.field('overview')} items={overview} />

          <Divider />

          <Typography variant="subtitle1" fontWeight={700}>
            Macro trajectory
          </Typography>
          <MarketTrajectoryChart
            id={ids.field('trajectory-chart')}
            ariaLabel={marketResearchCopy.trajectoryAria}
            baselineYear={macro?.baselineYear || 2026}
            baselineValueUsd={macro?.baselineValueUsd}
            forecastYear={macro?.forecastYear || 2031}
            forecastValueUsd={macro?.forecastValueUsd}
            caption={marketResearchCopy.trajectoryCaption}
          />

          {(accounts?.byCompanySize || []).length > 0 ? (
            <Box>
              <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                Account demographics
              </Typography>
              <Table size="small" id={ids.field('accounts-table')}>
                <TableHead>
                  <TableRow>
                    <TableCell>Tier</TableCell>
                    <TableCell align="right">Accounts</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(accounts?.byCompanySize || []).map((row) => (
                    <TableRow key={row.tier}>
                      <TableCell>{row.tier}</TableCell>
                      <TableCell align="right">{row.count.toLocaleString('en-US')}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          ) : null}

          <Typography variant="subtitle1" fontWeight={700}>
            Data confidence (sizing-critical)
          </Typography>
          <ConfidenceBarsChart
            id={ids.field('confidence-chart')}
            ariaLabel={marketResearchCopy.confidenceAria}
            rows={value.variableConfidence || []}
            overallConfidencePct={value.overallConfidencePct}
            caption={marketResearchCopy.confidenceCaption}
          />

          {(qual?.portersFiveForces || []).length > 0 ? (
            <>
              <Typography variant="subtitle1" fontWeight={700}>
                Porter&apos;s Five Forces
              </Typography>
              <PorterRadarChart
                id={ids.field('porter-chart')}
                ariaLabel={marketResearchCopy.porterAria}
                forces={(qual?.portersFiveForces || [])
                  .filter((f): f is NonNullable<typeof f> & { force: string; score1to5: number } =>
                    Boolean(f?.force && f.score1to5 != null),
                  )
                  .map((f) => ({ force: f.force, score1to5: f.score1to5 }))}
                caption={marketResearchCopy.porterCaption}
              />
            </>
          ) : null}

          {(qual?.competitiveLandscape || []).length > 0 ? (
            <Box>
              <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                Competitive landscape
              </Typography>
              <Table size="small" id={ids.field('competitors-table')}>
                <TableHead>
                  <TableRow>
                    <TableCell>Name</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell>Strength</TableCell>
                    <TableCell>Friction</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(qual?.competitiveLandscape || []).map((row) => (
                    <TableRow key={row.name}>
                      <TableCell>{row.name}</TableCell>
                      <TableCell>{row.type}</TableCell>
                      <TableCell>{row.coreStrength || '—'}</TableCell>
                      <TableCell>{row.customerFriction || '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          ) : null}

          {(qual?.analystPredictions || []).length > 0 ? (
            <Box>
              <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                Analyst predictions
              </Typography>
              <Stack spacing={1} id={ids.field('predictions')}>
                {(qual?.analystPredictions || []).map((p, i) => (
                  <Typography key={`${p.statement.slice(0, 24)}-${i}`} variant="body2">
                    {p.horizonYear ? `${p.horizonYear}: ` : ''}
                    {p.statement}
                  </Typography>
                ))}
              </Stack>
            </Box>
          ) : null}

          {(value.jtbdPainClusters || []).length > 0 ? (
            <Box>
              <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                JTBD pain clusters (sentiment-only)
              </Typography>
              <Stack spacing={1} id={ids.field('pain-clusters')}>
                {(value.jtbdPainClusters || []).map((c) => (
                  <Box key={c.theme}>
                    <Typography variant="body2" fontWeight={600}>
                      {c.theme}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {c.evidence}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            </Box>
          ) : null}

          {value.executiveMemoMarkdown ? (
            <Box id={ids.field('memo')}>
              <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                Executive memo
              </Typography>
              <Typography variant="body2" color="text.secondary" whiteSpace="pre-wrap">
                {value.executiveMemoMarkdown}
              </Typography>
            </Box>
          ) : null}
        </>
      ) : null}

      <Stack direction="row" spacing={1.5} justifyContent="flex-end" flexWrap="wrap" useFlexGap>
        <Button id={ids.back} variant="outlined" onClick={onBack} disabled={busy}>
          Back
        </Button>
        {!locked ? (
          <Button
            id={ids.field('run')}
            variant="outlined"
            disabled={busy}
            onClick={onRun}
          >
            {hasDossier
              ? marketResearchCopy.rerunSecondaryLabel
              : marketResearchCopy.runSecondaryLabel}
          </Button>
        ) : null}
        {!locked ? (
          <Button
            id={ids.continue}
            variant="contained"
            disabled={busy || !hasDossier}
            onClick={onLock}
          >
            {marketResearchCopy.lockDossierLabel}
          </Button>
        ) : (
          <Button id={ids.continue} variant="contained" onClick={onLock}>
            {marketResearchCopy.proceedToSufficiency}
          </Button>
        )}
      </Stack>
    </Stack>
  );
}
