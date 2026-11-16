'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { BarChart } from '@mui/x-charts/BarChart';
import { pretotypingCopy } from '@/cms/pretotyping';
import type {
  LandingCopyPage,
  PaintedDoorProcessStep,
  QualitativeFollowUp,
  Stage63CopyDraft,
  Stage63DeployDraft,
} from '@/lib/pretotyping/artifacts/painted-door-schemas';
import type { FunnelArmAggregate } from '@/lib/pretotyping/painted-door/funnel';

type Props = {
  value: Stage63CopyDraft;
  deploy: Stage63DeployDraft;
  funnelArms: FunnelArmAggregate[];
  qualitativeCount: number;
  locked?: boolean;
  onChange: (next: Stage63CopyDraft) => void;
  onGenerateCopy: () => void;
  onApproveCopy: () => void;
  onBuild: () => void;
  onRefreshFunnel: () => void;
  /** Jump to Outcome / report screen after publish. */
  onContinueToOutcome?: () => void;
  busy?: boolean;
};

const cellWrap = {
  whiteSpace: 'pre-wrap' as const,
  wordBreak: 'break-word' as const,
  verticalAlign: 'top' as const,
};

export function PaintedDoorSection({
  value,
  deploy,
  funnelArms,
  qualitativeCount,
  locked,
  onChange,
  onGenerateCopy,
  onApproveCopy,
  onBuild,
  onRefreshFunnel,
  onContinueToOutcome,
  busy,
}: Props) {
  const step: PaintedDoorProcessStep = value.processStep || 'copy';
  const [selectedExp, setSelectedExp] = React.useState(value.pages[0]?.expId || '');

  React.useEffect(() => {
    if (!selectedExp && value.pages[0]?.expId) setSelectedExp(value.pages[0].expId);
  }, [value.pages, selectedExp]);

  const selectedArm = funnelArms.find((a) => a.expId === selectedExp) || funnelArms[0];
  const selectedPage = value.pages.find((p) => p.expId === selectedExp) || value.pages[0];

  const updatePage = (expId: string, patch: Partial<LandingCopyPage>) => {
    if (locked) return;
    onChange({
      ...value,
      pages: value.pages.map((p) => (p.expId === expId ? { ...p, ...patch } : p)),
    });
  };

  const addFollowUp = () => {
    if (locked) return;
    const id = `fu_${Date.now()}`;
    const row: QualitativeFollowUp = {
      id,
      expId: selectedExp || value.pages[0]?.expId || '',
      contactEmail: '',
      contactedAt: new Date().toISOString().slice(0, 10),
      notes: '',
    };
    onChange({
      ...value,
      qualitativeFollowUps: [...value.qualitativeFollowUps, row],
    });
  };

  const updateFollowUp = (id: string, patch: Partial<QualitativeFollowUp>) => {
    if (locked) return;
    onChange({
      ...value,
      qualitativeFollowUps: value.qualitativeFollowUps.map((f) =>
        f.id === id ? { ...f, ...patch } : f,
      ),
    });
  };

  return (
    <Stack spacing={3}>
      <Stack direction="row" spacing={1} flexWrap="wrap">
        {(['copy', 'build_publish', 'measure'] as PaintedDoorProcessStep[]).map((s) => (
          <Chip
            key={s}
            label={s === 'build_publish' ? 'Build' : s === 'measure' ? 'Measure' : 'Copy'}
            color={step === s ? 'primary' : 'default'}
            variant={step === s ? 'filled' : 'outlined'}
            onClick={() => !locked && onChange({ ...value, processStep: s })}
          />
        ))}
      </Stack>

      {step === 'copy' ? (
        <Stack spacing={2}>
          <Typography color="text.secondary">{pretotypingCopy.paintedDoorCopyHelp}</Typography>
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" disabled={locked || busy} onClick={onGenerateCopy}>
              {pretotypingCopy.generateCopyLabel}
            </Button>
            <Button
              variant="contained"
              disabled={locked || busy || !value.pages.length}
              onClick={onApproveCopy}
            >
              {pretotypingCopy.approveCopyLabel}
            </Button>
          </Stack>
          {!value.pages.length ? (
            <Alert severity="info">{pretotypingCopy.paintedDoorEmptyCopy}</Alert>
          ) : (
            value.pages.map((page) => (
              <Paper key={page.expId} variant="outlined" sx={{ p: 2 }}>
                <Stack spacing={1.5}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography fontWeight={700}>
                      {page.expId} · {page.icpId}
                    </Typography>
                    {page.approved ? <Chip size="small" color="success" label="Approved" /> : null}
                  </Stack>
                  <TextField
                    label="Hero"
                    fullWidth
                    disabled={locked || page.approved}
                    value={page.hero}
                    onChange={(e) => updatePage(page.expId, { hero: e.target.value })}
                  />
                  <TextField
                    label="Subhead"
                    fullWidth
                    multiline
                    minRows={2}
                    disabled={locked || page.approved}
                    value={page.subhead}
                    onChange={(e) => updatePage(page.expId, { subhead: e.target.value })}
                  />
                  <TextField
                    label="CTA"
                    disabled={locked || page.approved}
                    value={page.ctaLabel}
                    onChange={(e) => updatePage(page.expId, { ctaLabel: e.target.value })}
                  />
                  <TextField
                    label="Waitlist framing"
                    fullWidth
                    disabled={locked || page.approved}
                    value={page.waitlistFraming}
                    onChange={(e) => updatePage(page.expId, { waitlistFraming: e.target.value })}
                  />
                  <TextField
                    label="Proof bullets (one per line)"
                    fullWidth
                    multiline
                    minRows={3}
                    disabled={locked || page.approved}
                    value={page.proofBullets.join('\n')}
                    onChange={(e) =>
                      updatePage(page.expId, {
                        proofBullets: e.target.value.split('\n').filter(Boolean),
                      })
                    }
                  />
                  <Typography variant="body2" color="text.secondary">
                    Path {page.path} · UTM {page.utmCampaign}
                  </Typography>
                </Stack>
              </Paper>
            ))
          )}
        </Stack>
      ) : null}

      {step === 'build_publish' ? (
        <Stack spacing={2}>
          <Typography color="text.secondary">{pretotypingCopy.paintedDoorBuildHelp}</Typography>
          <Button
            variant="contained"
            disabled={locked || busy || !value.pages.every((p) => p.approved)}
            onClick={onBuild}
          >
            {pretotypingCopy.buildLandingLabel}
          </Button>
          {deploy.appUrl ? (
            <Stack spacing={1.5}>
              <Alert severity="success">
                Live page:{' '}
                <a href={deploy.appUrl} target="_blank" rel="noreferrer">
                  {deploy.appUrl}
                </a>
              </Alert>
              <Typography color="text.secondary">
                {pretotypingCopy.paintedDoorPublishedNext}
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                <Button
                  variant="contained"
                  disabled={locked}
                  onClick={() => {
                    onChange({ ...value, processStep: 'measure' });
                    onRefreshFunnel();
                  }}
                >
                  {pretotypingCopy.viewMeasurementsLabel}
                </Button>
                <Button
                  variant="outlined"
                  disabled={locked || !onContinueToOutcome}
                  onClick={() => onContinueToOutcome?.()}
                >
                  {pretotypingCopy.continueToOutcomeLabel}
                </Button>
              </Stack>
            </Stack>
          ) : (
            <Alert severity="info">{pretotypingCopy.paintedDoorNoDeploy}</Alert>
          )}
          {deploy.arms.length ? (
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Experiment</TableCell>
                    <TableCell>Page path</TableCell>
                    <TableCell>Campaign tag</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {deploy.arms.map((arm) => (
                    <TableRow key={arm.expId}>
                      <TableCell>{arm.expId}</TableCell>
                      <TableCell sx={cellWrap}>{arm.path}</TableCell>
                      <TableCell>{arm.utmCampaign}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          ) : null}
        </Stack>
      ) : null}

      {step === 'measure' ? (
        <Stack spacing={2.5}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            spacing={1}
          >
            <Typography color="text.secondary">{pretotypingCopy.paintedDoorMeasureHelp}</Typography>
            <Button size="small" variant="outlined" onClick={onRefreshFunnel} disabled={busy}>
              Refresh funnel
            </Button>
          </Stack>

          <FormControlLabel
            control={
              <Switch
                checked={Boolean(value.sampleGateBypass)}
                disabled={locked}
                onChange={(e) =>
                  onChange({ ...value, sampleGateBypass: e.target.checked })
                }
              />
            }
            label={pretotypingCopy.sampleGateBypassLabel}
          />

          {value.pages.length > 1 ? (
            <TextField
              select
              label="Arm"
              size="small"
              value={selectedArm?.expId || ''}
              onChange={(e) => setSelectedExp(e.target.value)}
              sx={{ maxWidth: 280 }}
            >
              {value.pages.map((p) => (
                <MenuItem key={p.expId} value={p.expId}>
                  {p.expId}
                </MenuItem>
              ))}
            </TextField>
          ) : null}

          {selectedArm ? (
            <Paper variant="outlined" sx={{ p: 2 }}>
              <Typography fontWeight={700} mb={1}>
                Funnel — {selectedArm.expId}
              </Typography>
              <BarChart
                height={260}
                series={[
                  {
                    data: selectedArm.stages.map((s) => s.uniqueCount),
                    label: 'Unique',
                  },
                ]}
                xAxis={[
                  {
                    data: selectedArm.stages.map((s) => s.event),
                    scaleType: 'band',
                  },
                ]}
              />
              <Box mt={1}>
                <Typography variant="body2" gutterBottom>
                  Sample {selectedArm.visitors} / {selectedArm.playbookN}
                  {selectedArm.sampleMet ? ' ✓' : ''}
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={Math.min(
                    100,
                    (selectedArm.visitors / Math.max(selectedArm.playbookN, 1)) * 100,
                  )}
                />
              </Box>
            </Paper>
          ) : (
            <Alert severity="info">{pretotypingCopy.paintedDoorEmptyFunnel}</Alert>
          )}

          {funnelArms.length > 0 ? (
            <Paper variant="outlined" sx={{ p: 2 }}>
              <Typography fontWeight={700} mb={1}>
                Arm comparison — signup % vs CR_High
              </Typography>
              <BarChart
                height={280}
                series={[
                  {
                    data: funnelArms.map((a) => Math.round(a.signupRate * 1000) / 10),
                    label: 'Signup %',
                  },
                  {
                    data: funnelArms.map((a) => Math.round(a.crHigh * 1000) / 10),
                    label: 'CR_High %',
                  },
                ]}
                xAxis={[
                  {
                    data: funnelArms.map((a) => a.expId),
                    scaleType: 'band',
                  },
                ]}
              />
            </Paper>
          ) : null}

          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>EXP</TableCell>
                  <TableCell>Path</TableCell>
                  <TableCell align="right">Visitors</TableCell>
                  <TableCell align="right">CTA %</TableCell>
                  <TableCell align="right">Signup %</TableCell>
                  <TableCell align="right">CR_High %</TableCell>
                  <TableCell>Sample</TableCell>
                  <TableCell>Verdict</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {funnelArms.map((arm) => (
                  <TableRow key={arm.expId}>
                    <TableCell>{arm.expId}</TableCell>
                    <TableCell sx={cellWrap}>{arm.path}</TableCell>
                    <TableCell align="right">{arm.visitors}</TableCell>
                    <TableCell align="right">{(arm.ctaRate * 100).toFixed(1)}</TableCell>
                    <TableCell align="right">{(arm.signupRate * 100).toFixed(1)}</TableCell>
                    <TableCell align="right">{(arm.crHigh * 100).toFixed(1)}</TableCell>
                    <TableCell>
                      {arm.sampleMet ? 'Met' : arm.sampleGateBypass ? 'Bypass' : 'Short'}
                    </TableCell>
                    <TableCell>
                      <Chip size="small" label={arm.verdict} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap={1}
          >
            <Typography fontWeight={700}>
              Qualitative follow-ups ({qualitativeCount}/3)
            </Typography>
            <Button size="small" disabled={locked} onClick={addFollowUp}>
              Add follow-up
            </Button>
          </Stack>
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>EXP</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell>Notes</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {value.qualitativeFollowUps.map((fu) => (
                  <TableRow key={fu.id}>
                    <TableCell>
                      <TextField
                        select
                        size="small"
                        disabled={locked}
                        value={fu.expId}
                        onChange={(e) => updateFollowUp(fu.id, { expId: e.target.value })}
                      >
                        {value.pages.map((p) => (
                          <MenuItem key={p.expId} value={p.expId}>
                            {p.expId}
                          </MenuItem>
                        ))}
                      </TextField>
                    </TableCell>
                    <TableCell>
                      <TextField
                        size="small"
                        disabled={locked}
                        value={fu.contactEmail}
                        onChange={(e) =>
                          updateFollowUp(fu.id, { contactEmail: e.target.value })
                        }
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        size="small"
                        type="date"
                        disabled={locked}
                        value={fu.contactedAt.slice(0, 10)}
                        onChange={(e) =>
                          updateFollowUp(fu.id, { contactedAt: e.target.value })
                        }
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        size="small"
                        fullWidth
                        disabled={locked}
                        value={fu.notes}
                        onChange={(e) => updateFollowUp(fu.id, { notes: e.target.value })}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          {selectedPage ? (
            <Typography variant="caption" color="text.secondary">
              Thresholds: Pass ≥12% signup & ≥7% CR_High · Fail &lt;6% · Arm {selectedPage.path}
            </Typography>
          ) : null}
        </Stack>
      ) : null}
    </Stack>
  );
}
