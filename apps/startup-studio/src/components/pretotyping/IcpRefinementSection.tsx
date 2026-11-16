'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { pretotypingCopy } from '@/cms/pretotyping';
import {
  formatAToFormatB,
  type IcpFormatARow,
  type ProcessStep,
  type Stage61Draft,
} from '@/lib/pretotyping/artifacts/icp-schemas';

type Props = {
  value: Stage61Draft;
  locked?: boolean;
  onChange: (next: Stage61Draft) => void;
};

const STEPS: Array<{ id: ProcessStep; label: string }> = [
  { id: 'matrix', label: '1. Matrix' },
  { id: 'refine', label: '2. Refine' },
  { id: 'scoring', label: '3. Scoring' },
  { id: 'final_select', label: '4. Final K' },
  { id: 'hypotheses', label: '5. Hypotheses' },
];

const STEP_ORDER = STEPS.map((s) => s.id);

const cellWrap = {
  whiteSpace: 'pre-wrap' as const,
  wordBreak: 'break-word' as const,
  verticalAlign: 'top' as const,
};

function nextStepGate(draft: Stage61Draft, from: ProcessStep): string | null {
  if (from === 'matrix' && draft.formatA.length < 6) {
    return 'Prefill the Format A matrix (6–9 rows) before continuing.';
  }
  if (from === 'final_select') {
    const selected = draft.formatA.filter((r) => r.status === 'SELECTED_FINAL').length;
    if (selected < 2 || selected > 3) {
      return 'Select 2–3 Final ICP candidates before continuing.';
    }
  }
  return null;
}

function normalizeProcessStep(raw: string | undefined): ProcessStep {
  if (raw === 'audit') return 'refine';
  if ((STEP_ORDER as readonly string[]).includes(raw || '')) return raw as ProcessStep;
  return 'matrix';
}

export function IcpRefinementSection({ value, locked, onChange }: Props) {
  const step = normalizeProcessStep(value.processStep);
  const stepIndex = Math.max(0, STEP_ORDER.indexOf(step));
  const selectedCount = value.formatA.filter((r) => r.status === 'SELECTED_FINAL').length;
  const [stepError, setStepError] = React.useState<string | null>(null);

  const setStep = (processStep: ProcessStep) => {
    // Locked drafts stay reviewable across all substeps.
    setStepError(null);
    onChange({ ...value, processStep });
  };

  const updateRow = (icpId: string, patch: Partial<IcpFormatARow>) => {
    if (locked) return;
    onChange({
      ...value,
      formatA: value.formatA.map((r) => (r.icpId === icpId ? { ...r, ...patch } : r)),
    });
  };

  const toggleFinal = (icpId: string) => {
    if (locked) return;
    const row = value.formatA.find((r) => r.icpId === icpId);
    if (!row) return;
    if (row.status === 'SELECTED_FINAL') {
      updateRow(icpId, {
        status: 'ELIMINATED',
        eliminationNote: row.eliminationNote || 'Dropped from Final K',
      });
      return;
    }
    if (selectedCount >= 3) return;
    updateRow(icpId, { status: 'SELECTED_FINAL', eliminationNote: undefined });
  };

  const syncFormatBFromSelection = () => {
    setStepError(null);
    const finals = value.formatA.filter((r) => r.status === 'SELECTED_FINAL');
    const others = value.formatA.map((r) =>
      r.status === 'SELECTED_FINAL'
        ? r
        : {
            ...r,
            status: 'ELIMINATED' as const,
            eliminationNote: r.eliminationNote || 'Not selected for Final K',
          },
    );
    onChange({
      ...value,
      formatA: others,
      formatB: finals.map(formatAToFormatB),
      processStep: 'hypotheses',
    });
  };

  const goBack = () => {
    if (stepIndex <= 0) return;
    setStep(STEP_ORDER[stepIndex - 1]);
  };

  const goNext = () => {
    const gate = locked ? null : nextStepGate(value, step);
    if (gate) {
      setStepError(gate);
      return;
    }
    if (step === 'final_select' && !locked) {
      syncFormatBFromSelection();
      return;
    }
    if (stepIndex >= STEP_ORDER.length - 1) return;
    setStep(STEP_ORDER[stepIndex + 1]);
  };

  const nextLabel =
    step === 'matrix'
      ? 'Continue to Refine'
      : step === 'refine'
        ? 'Continue to Scoring'
        : step === 'scoring'
          ? 'Continue to Final K'
          : step === 'final_select'
            ? 'Build Format B & continue'
            : null;

  return (
    <Stack spacing={2.5}>
      <Typography color="text.secondary">{pretotypingCopy.icpHelp}</Typography>

      <Stack direction="row" flexWrap="wrap" gap={1} alignItems="center">
        {STEPS.map((s, index) => (
          <Chip
            key={s.id}
            label={s.label}
            color={step === s.id ? 'primary' : index < stepIndex ? 'success' : 'default'}
            variant={step === s.id ? 'filled' : 'outlined'}
            onClick={() => setStep(s.id)}
            clickable
          />
        ))}
        {locked ? (
          <Typography variant="caption" color="text.secondary">
            Locked — browsing for review
          </Typography>
        ) : null}
      </Stack>

      {stepError ? <Alert severity="warning">{stepError}</Alert> : null}

      {!value.formatA.length ? (
        <Alert severity="info">Prefill from previous phases to draft the Format A matrix.</Alert>
      ) : null}

      {step === 'matrix' && value.formatA.length ? (
        <FormatATable rows={value.formatA} locked={locked} onUpdate={updateRow} />
      ) : null}

      {step === 'refine' && value.formatA.length ? (
        <Stack spacing={1.5}>
          <Alert severity="info">{pretotypingCopy.refineStepHelp}</Alert>
          <Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'action.hover' }}>
            <Typography variant="subtitle2" fontWeight={700} gutterBottom>
              Examples
            </Typography>
            <Typography variant="caption" display="block" fontWeight={700}>
              Selection Criteria
            </Typography>
            <ul style={{ margin: '4px 0 8px', paddingLeft: 18 }}>
              {pretotypingCopy.selectionCriteriaExamples.map((ex) => (
                <li key={ex}>
                  <Typography variant="caption">{ex}</Typography>
                </li>
              ))}
            </ul>
            <Typography variant="caption" display="block" fontWeight={700}>
              Elimination Criteria
            </Typography>
            <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
              {pretotypingCopy.eliminationCriteriaExamples.map((ex) => (
                <li key={ex}>
                  <Typography variant="caption">{ex}</Typography>
                </li>
              ))}
            </ul>
          </Paper>
          {value.formatA.map((row) => (
            <Paper key={row.icpId} variant="outlined" sx={{ p: 2 }}>
              <Stack spacing={1.5}>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                  <Typography fontWeight={700}>{row.icpId}</Typography>
                  <Chip size="small" label={row.status} />
                </Stack>
                <TextField
                  size="small"
                  fullWidth
                  multiline
                  minRows={2}
                  label="One-line strict ICP definition (SDR-ready)"
                  value={row.oneLineStrictDefinition}
                  disabled={locked}
                  onChange={(e) => updateRow(row.icpId, { oneLineStrictDefinition: e.target.value })}
                />
                <TextField
                  size="small"
                  fullWidth
                  multiline
                  minRows={2}
                  label="Observable prior behaviors (one per line)"
                  value={row.observablePriorBehaviors.join('\n')}
                  disabled={locked}
                  onChange={(e) =>
                    updateRow(row.icpId, {
                      observablePriorBehaviors: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                />
                <TextField
                  size="small"
                  fullWidth
                  multiline
                  minRows={2}
                  label="Primary channels (one per line)"
                  value={row.primaryChannels.join('\n')}
                  disabled={locked}
                  onChange={(e) =>
                    updateRow(row.icpId, {
                      primaryChannels: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                />
                <TextField
                  size="small"
                  fullWidth
                  multiline
                  minRows={2}
                  label="Selection Criteria (optional — one INCLUDE rule per line)"
                  helperText="Who an SDR should include. Prefill is editable; aim for ≥3 measurable rules before lock."
                  value={(row.selectionCriteria || []).join('\n')}
                  disabled={locked}
                  onChange={(e) =>
                    updateRow(row.icpId, {
                      selectionCriteria: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                />
                <TextField
                  size="small"
                  fullWidth
                  multiline
                  minRows={2}
                  label="Elimination Criteria (optional — one EXCLUDE rule per line)"
                  helperText="Hard outs that prevent spend on non-buyers. Keep mutually exclusive vs Selection Criteria."
                  value={(row.eliminationCriteria || []).join('\n')}
                  disabled={locked}
                  onChange={(e) =>
                    updateRow(row.icpId, {
                      eliminationCriteria: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                />
                <TextField
                  size="small"
                  fullWidth
                  multiline
                  minRows={2}
                  label="Refine notes / founder answers"
                  value={row.auditNotes || ''}
                  disabled={locked}
                  onChange={(e) => updateRow(row.icpId, { auditNotes: e.target.value })}
                />
                <Button
                  size="small"
                  variant="outlined"
                  disabled={locked}
                  onClick={() => updateRow(row.icpId, { status: 'REFINED' })}
                >
                  Mark refined
                </Button>
              </Stack>
            </Paper>
          ))}
        </Stack>
      ) : null}

      {step === 'scoring' && value.formatA.length ? (
        <TableContainer component={Paper} variant="outlined" sx={{ overflowX: 'auto' }}>
          <Table size="small" sx={{ minWidth: 640 }}>
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>Segment</TableCell>
                <TableCell>Aulet/HXC</TableCell>
                <TableCell>Phase 4 signal</TableCell>
                <TableCell>Rationale</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {[...value.formatA]
                .sort((a, b) => b.auletHxcScore - a.auletHxcScore)
                .map((row) => (
                  <TableRow key={row.icpId}>
                    <TableCell>{row.icpId}</TableCell>
                    <TableCell sx={cellWrap}>{row.segmentLabel}</TableCell>
                    <TableCell>
                      <TextField
                        select
                        size="small"
                        value={row.auletHxcScore}
                        disabled={locked}
                        onChange={(e) =>
                          updateRow(row.icpId, { auletHxcScore: Number(e.target.value) })
                        }
                        sx={{ minWidth: 88 }}
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <MenuItem key={n} value={n}>
                            {n}
                          </MenuItem>
                        ))}
                      </TextField>
                    </TableCell>
                    <TableCell sx={cellWrap}>
                      {row.phase4Signal.painConfirmPercent != null
                        ? `${row.phase4Signal.painConfirmPercent}%`
                        : '—'}
                    </TableCell>
                    <TableCell sx={cellWrap}>{row.auletRationale}</TableCell>
                    <TableCell>
                      <Chip size="small" label={row.status} />
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </TableContainer>
      ) : null}

      {step === 'final_select' && value.formatA.length ? (
        <Stack spacing={1.5}>
          <Alert severity={selectedCount >= 2 && selectedCount <= 3 ? 'success' : 'warning'}>
            Select 2–3 Final ICP candidates ({selectedCount}/3). Non-selected rows need an
            elimination note.
          </Alert>
          {value.formatA.map((row) => (
            <Paper key={row.icpId} variant="outlined" sx={{ p: 2 }}>
              <Stack spacing={1}>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  justifyContent="space-between"
                  alignItems={{ sm: 'center' }}
                  gap={1}
                >
                  <Box>
                    <Typography fontWeight={700}>
                      {row.icpId} · {row.segmentLabel}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Score {row.auletHxcScore.toFixed(1)} · {row.model} · {row.industryVertical}
                    </Typography>
                  </Box>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={row.status === 'SELECTED_FINAL'}
                        disabled={
                          locked ||
                          (row.status !== 'SELECTED_FINAL' && selectedCount >= 3)
                        }
                        onChange={() => toggleFinal(row.icpId)}
                      />
                    }
                    label="Finalist"
                  />
                </Stack>
                <Typography variant="body2" sx={cellWrap}>
                  {row.oneLineStrictDefinition}
                </Typography>
                {row.status !== 'SELECTED_FINAL' ? (
                  <TextField
                    size="small"
                    fullWidth
                    label="Elimination / merge note"
                    value={row.eliminationNote || ''}
                    disabled={locked}
                    onChange={(e) =>
                      updateRow(row.icpId, {
                        status: 'ELIMINATED',
                        eliminationNote: e.target.value,
                      })
                    }
                  />
                ) : null}
              </Stack>
            </Paper>
          ))}
        </Stack>
      ) : null}

      {step === 'hypotheses' ? (
        <Stack spacing={2}>
          {value.formatB.length ? (
            <Box>
              <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                Format B — Final ICPs ({value.formatB.length})
              </Typography>
              <FinalIcpComparisonTable rows={value.formatB} />
            </Box>
          ) : (
            <Alert severity="warning">Select Final K and continue to build Format B first.</Alert>
          )}

          <FormControlLabel
            control={
              <Checkbox
                checked={value.trafficAcknowledgement}
                disabled={locked}
                onChange={(e) =>
                  onChange({ ...value, trafficAcknowledgement: e.target.checked })
                }
              />
            }
            label={pretotypingCopy.trafficAckLabel}
          />

          {value.hypotheses.length ? (
            <Box>
              <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                Final ICP Hypotheses
              </Typography>
              <HypothesisTable rows={value.hypotheses} />
            </Box>
          ) : (
            <Alert severity="info">
              Use “Generate Final ICP Hypotheses” above, then lock the section with the footer
              below.
            </Alert>
          )}
        </Stack>
      ) : null}

      {value.formatA.length ? (
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          spacing={1.5}
          pt={1}
        >
          <Button variant="text" onClick={goBack} disabled={stepIndex === 0}>
            Back
          </Button>
          {nextLabel ? (
            <Button variant="contained" onClick={goNext}>
              {nextLabel}
            </Button>
          ) : (
            <Typography variant="body2" color="text.secondary" alignSelf="center">
              {locked
                ? 'Browse prior steps anytime — section is locked.'
                : 'Generate hypotheses (if needed), then lock Final ICPs below.'}
            </Typography>
          )}
        </Stack>
      ) : null}
    </Stack>
  );
}

function FormatATable({
  rows,
  locked,
  onUpdate,
}: {
  rows: IcpFormatARow[];
  locked?: boolean;
  onUpdate: (id: string, patch: Partial<IcpFormatARow>) => void;
}) {
  return (
    <TableContainer component={Paper} variant="outlined" sx={{ overflowX: 'auto' }}>
      <Table size="small" sx={{ minWidth: 900, tableLayout: 'fixed' }}>
        <TableHead>
          <TableRow>
            <TableCell width={88}>ID</TableCell>
            <TableCell width="18%">Segment</TableCell>
            <TableCell width="28%">One-line definition</TableCell>
            <TableCell width={72}>Model</TableCell>
            <TableCell width="16%">Trigger</TableCell>
            <TableCell width="14%">Channels</TableCell>
            <TableCell width={88}>Status</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.icpId} hover>
              <TableCell sx={cellWrap}>{row.icpId}</TableCell>
              <TableCell sx={cellWrap}>{row.segmentLabel}</TableCell>
              <TableCell sx={cellWrap}>
                <TextField
                  size="small"
                  fullWidth
                  multiline
                  minRows={2}
                  value={row.oneLineStrictDefinition}
                  disabled={locked}
                  onChange={(e) =>
                    onUpdate(row.icpId, { oneLineStrictDefinition: e.target.value })
                  }
                />
              </TableCell>
              <TableCell>{row.model}</TableCell>
              <TableCell sx={cellWrap}>{row.triggerPainAndEvent}</TableCell>
              <TableCell sx={cellWrap}>{row.primaryChannels.join('; ')}</TableCell>
              <TableCell>
                <Chip size="small" label={row.status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export function FinalIcpComparisonTable({
  rows,
}: {
  rows: Stage61Draft['formatB'];
}) {
  if (!rows.length) return null;
  return (
    <TableContainer component={Paper} variant="outlined" sx={{ overflowX: 'auto' }}>
      <Table size="small" sx={{ minWidth: 720, tableLayout: 'fixed' }}>
        <TableHead>
          <TableRow>
            <TableCell width={100}>Attribute</TableCell>
            {rows.map((r) => (
              <TableCell key={r.icpId} sx={cellWrap}>
                {r.icpId}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {(
            [
              ['Segment', (r) => r.segmentSubSegment],
              ['One-line', (r) => r.oneLineStrictDefinition],
              ['Model / Industry / Geo', (r) => r.modelIndustryGeo],
              ['Firmographics', (r) => r.firmographicsAndQualifiers],
              ['Observable behavior', (r) => r.observablePriorBehavior],
              ['Trigger / loss', (r) => r.triggerPainQuantifiedLoss],
              ['Buying center', (r) => r.buyingCenterMapping],
              ['Channels', (r) => r.channelsAndSourcing],
              ['Selection Criteria', (r) => r.selectionCriteria.join('; ')],
              ['Elimination Criteria', (r) => r.eliminationCriteria.join('; ')],
            ] as Array<[string, (r: (typeof rows)[number]) => string]>
          ).map(([label, getter]) => (
            <TableRow key={label}>
              <TableCell sx={{ fontWeight: 700 }}>{label}</TableCell>
              {rows.map((r) => (
                <TableCell key={r.icpId} sx={cellWrap}>
                  {getter(r)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export function HypothesisTable({ rows }: { rows: Stage61Draft['hypotheses'] }) {
  if (!rows.length) return null;
  return (
    <TableContainer component={Paper} variant="outlined" sx={{ overflowX: 'auto' }}>
      <Table size="small" sx={{ minWidth: 800, tableLayout: 'fixed' }}>
        <TableHead>
          <TableRow>
            <TableCell width={100}>HYP / ICP</TableCell>
            <TableCell width="18%">Assumptions</TableCell>
            <TableCell width="18%">H1 / H0</TableCell>
            <TableCell width="16%">Messaging / CTA</TableCell>
            <TableCell width="16%">Method / N</TableCell>
            <TableCell width="16%">Gates / Risks</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((h) => (
            <TableRow key={h.hypothesisId}>
              <TableCell sx={cellWrap}>
                <Typography variant="body2" fontWeight={700}>
                  {h.hypothesisId}
                </Typography>
                <Typography variant="caption">{h.icpId}</Typography>
              </TableCell>
              <TableCell sx={cellWrap}>
                A: {h.assumptionA}
                {'\n'}B: {h.assumptionB}
              </TableCell>
              <TableCell sx={cellWrap}>
                H1: {h.xyzH1}
                {'\n'}H0: {h.xyzH0}
              </TableCell>
              <TableCell sx={cellWrap}>{h.messagingToneCta}</TableCell>
              <TableCell sx={cellWrap}>
                {h.methodologyIvDv}
                {'\n'}
                {h.trafficAndMinN}
              </TableCell>
              <TableCell sx={cellWrap}>
                {h.passIterateFail}
                {'\n'}
                {h.fatalRisksGuardrail}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
