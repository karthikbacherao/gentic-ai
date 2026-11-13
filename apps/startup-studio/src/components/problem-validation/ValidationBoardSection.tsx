'use client';

import * as React from 'react';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { problemValidationCopy, problemValidationIds } from '@/cms/problem-validation';
import type {
  BoardDraft,
  FunnelMetrics,
  InterviewRecord,
  ManualQualityChecklist,
  MomTestEvidenceFields,
} from '@/lib/problem-validation/artifacts/board-schema';
import { deriveFunnelRates } from '@/lib/problem-validation/artifacts/board-schema';
import { EXPERIMENT_IDS } from '@/lib/problem-validation/artifacts/keys';
import { BeachheadPainChart } from '@/components/problem-validation/charts/BeachheadPainChart';
import { FunnelRatesChart } from '@/components/problem-validation/charts/FunnelRatesChart';
import { QualityPassChart } from '@/components/problem-validation/charts/QualityPassChart';
import { GeneratingProgress } from './GeneratingProgress';

type Props = {
  value: BoardDraft;
  locked: boolean;
  saving?: boolean;
  generating?: boolean;
  onChange: (next: BoardDraft) => void;
  onSave: () => void;
  onLock: () => void;
  onInit: () => void;
  onExtract: (interviewId: string) => Promise<void>;
  onConfirmEvidence: (input: {
    interviewId: string;
    evidence: MomTestEvidenceFields;
    qualityChecklist: ManualQualityChecklist;
  }) => Promise<void>;
  onReallocate: (experimentId: FunnelMetrics['experimentId']) => Promise<void>;
  onUploadSource: (interviewId: string, file: File) => Promise<void>;
  onBack: () => void;
};

function newInterview(seed?: Partial<InterviewRecord>): InterviewRecord {
  return {
    id: `int_${crypto.randomUUID()}`,
    experimentId: 'E1',
    segmentId: 'ICP-01',
    respondentAlias: '',
    networkType: 'cold_out_of_network',
    source: { pastedText: '', uploadIds: [] },
    extract: { status: 'pending' },
    artifactShared: false,
    artifactUploadIds: [],
    pilotOptIn: false,
    momTestPass: false,
    rejectionReason: 'MISSING_INTERVIEW_NOTES_OR_TRANSCRIPT',
    ...seed,
  };
}

function interviewSummaryLine(interview: InterviewRecord): string {
  const evidence = interview.evidence || interview.extract.confirmed || interview.extract.draft;
  const summary = evidence?.meetingSummary?.slice(0, 80) || 'No summary yet';
  const insights = evidence?.keyInsights?.slice(0, 60);
  return insights ? `${summary} · ${insights}` : summary;
}

export function ValidationBoardSection({
  value,
  locked,
  saving,
  generating,
  onChange,
  onSave,
  onLock,
  onInit,
  onExtract,
  onConfirmEvidence,
  onReallocate,
  onUploadSource,
  onBack,
}: Props) {
  const ids = problemValidationIds.section('board');
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [editingEvidence, setEditingEvidence] = React.useState<
    Record<string, MomTestEvidenceFields>
  >({});
  const [checklists, setChecklists] = React.useState<Record<string, ManualQualityChecklist>>({});

  const rollups = value.rollups;
  const busy = Boolean(saving || generating || busyId);

  const updateFunnel = (experimentId: FunnelMetrics['experimentId'], patch: Partial<FunnelMetrics>) => {
    const funnelByExperiment = value.funnelByExperiment.map((row) =>
      row.experimentId === experimentId ? { ...row, ...patch } : row,
    );
    onChange({ ...value, funnelByExperiment });
  };

  const updateInterview = (id: string, patch: Partial<InterviewRecord>) => {
    const interviews = value.interviews.map((row) =>
      row.id === id ? { ...row, ...patch } : row,
    );
    onChange({ ...value, interviews });
  };

  const addInterview = () => {
    const first = value.funnelByExperiment[0];
    onChange({
      ...value,
      interviews: [
        ...value.interviews,
        newInterview({
          experimentId: first?.experimentId || 'E1',
          segmentId: `ICP-0${(EXPERIMENT_IDS.indexOf(first?.experimentId || 'E1') + 1) || 1}`,
        }),
      ],
    });
  };

  if (!value.funnelByExperiment.length) {
    return (
      <Box id={ids.form}>
        <GeneratingProgress
          id={ids.field('generating')}
          active={Boolean(generating || saving)}
          label={problemValidationCopy.generatingLabel}
        />
        <Alert severity="info" sx={{ mb: 2 }}>
          Initialize the Validation Board from your locked discovery playbook.
        </Alert>
        <Stack direction="row" spacing={1.5} justifyContent="flex-end">
          <Button id={ids.back} variant="outlined" onClick={onBack}>
            Back
          </Button>
          <Button id={ids.continue} variant="contained" onClick={onInit} disabled={busy}>
            Open Validation Board
          </Button>
        </Stack>
      </Box>
    );
  }

  return (
    <Box id={ids.form} component="section">
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {problemValidationCopy.boardHelp}
      </Typography>
      <GeneratingProgress
        id={ids.field('generating')}
        active={busy}
        label={busyId ? 'Working on interview…' : problemValidationCopy.generatingLabel}
      />

      {rollups ? (
        <Alert severity={rollups.passedMomTestCount > 0 ? 'success' : 'info'} sx={{ mb: 2 }}>
          {rollups.passedMomTestCount} passed / {rollups.callsCompleted} logged · OON{' '}
          {rollups.outOfNetworkRatioPercent}% · Strong pain {rollups.strongPainPercentAmongPassed}% ·
          Artifacts {rollups.artifactsSecuredCount}
          {locked ? ' · Board locked (you can still add interviews)' : ''}
        </Alert>
      ) : null}

      <FunnelRatesChart
        id={ids.field('funnel-chart')}
        ariaLabel={problemValidationCopy.funnelChartAria}
        funnelByExperiment={value.funnelByExperiment}
        caption={problemValidationCopy.funnelChartCaption}
      />
      <QualityPassChart
        id={ids.field('quality-chart')}
        ariaLabel={problemValidationCopy.qualityChartAria}
        rollups={rollups}
        caption={problemValidationCopy.qualityChartCaption}
      />
      <BeachheadPainChart
        id={ids.field('beachhead-chart')}
        ariaLabel={problemValidationCopy.beachheadChartAria}
        interviews={value.interviews}
        caption={problemValidationCopy.beachheadChartCaption}
      />

      <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
        Discovery experiments
      </Typography>
      <Stack spacing={1.5} sx={{ mb: 3 }}>
        {value.funnelByExperiment.map((row) => {
          const rates = deriveFunnelRates(row);
          const expInterviews = value.interviews.filter((i) => i.experimentId === row.experimentId);
          const passed = expInterviews.filter((i) => i.momTestPass).length;
          const strong = expInterviews.filter(
            (i) => i.momTestPass && i.evidence?.icpFit === 'strong',
          ).length;
          const momPassRate =
            expInterviews.length === 0
              ? 0
              : Math.round((passed / expInterviews.length) * 1000) / 10;
          const strongFitRate =
            passed === 0 ? 0 : Math.round((strong / passed) * 1000) / 10;

          return (
            <Accordion
              key={row.experimentId}
              id={ids.field(`exp-${row.experimentId}`)}
              defaultExpanded={row.experimentId === 'E1'}
              disableGutters
              sx={{ overflow: 'hidden' }}
            >
              <AccordionSummary
                sx={{
                  minWidth: 0,
                  '& .MuiAccordionSummary-content': { minWidth: 0, overflow: 'hidden', my: 1 },
                }}
              >
                <Typography
                  fontWeight={700}
                  sx={{ overflowWrap: 'anywhere', wordBreak: 'break-word', pr: 1 }}
                >
                  {row.name || row.experimentId} · quota {row.targetInterviewQuota ?? 0}
                </Typography>
              </AccordionSummary>
              <AccordionDetails>
                <Stack spacing={1} sx={{ mb: 2 }}>
                  <TextField
                    label="Experiment ID & name"
                    size="small"
                    fullWidth
                    value={row.name || row.experimentId}
                    disabled={busy}
                    onChange={(e) => updateFunnel(row.experimentId, { name: e.target.value })}
                  />
                  <TextField
                    label="What's being discovered"
                    size="small"
                    fullWidth
                    multiline
                    minRows={2}
                    value={row.whatsBeingDiscovered || ''}
                    disabled={busy}
                    onChange={(e) =>
                      updateFunnel(row.experimentId, { whatsBeingDiscovered: e.target.value })
                    }
                  />
                  <TextField
                    label="Goals"
                    size="small"
                    fullWidth
                    multiline
                    minRows={2}
                    value={row.goals || ''}
                    disabled={busy}
                    onChange={(e) => updateFunnel(row.experimentId, { goals: e.target.value })}
                  />
                  <TextField
                    label="What's being tested"
                    size="small"
                    fullWidth
                    multiline
                    minRows={2}
                    value={row.whatsBeingTested || ''}
                    disabled={busy}
                    onChange={(e) =>
                      updateFunnel(row.experimentId, { whatsBeingTested: e.target.value })
                    }
                  />
                </Stack>

                <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                  Tracking metrics
                </Typography>
                <Stack direction="row" flexWrap="wrap" useFlexGap spacing={1} sx={{ mb: 1 }}>
                  {(
                    [
                      ['leadsContacted', 'Total outreach volume'],
                      ['messagesSent', 'Messages sent'],
                      ['opensCount', 'Opens'],
                      ['repliesCount', 'Replies'],
                      ['callsBooked', 'Calls booked'],
                      ['callsHeld', 'Calls held'],
                      ['falsePositivesDisqualified', 'False positives (DQ)'],
                      ['pilotOptInCount', 'Pilot / follow-up opt-ins'],
                    ] as const
                  ).map(([key, label]) => (
                    <TextField
                      key={key}
                      id={ids.field(`${row.experimentId}-${key}`)}
                      label={label}
                      type="number"
                      size="small"
                      value={row[key]}
                      disabled={busy}
                      onChange={(e) =>
                        updateFunnel(row.experimentId, {
                          [key]: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      inputProps={{ min: 0, style: { width: 88 } }}
                    />
                  ))}
                </Stack>
                <Stack direction="row" flexWrap="wrap" useFlexGap spacing={1} sx={{ mb: 1 }}>
                  <Chip size="small" label={`Open rate ${rates.openRatePercent}%`} />
                  <Chip size="small" label={`Reply rate ${rates.replyRatePercent}%`} />
                  <Chip size="small" label={`Show rate ${rates.showRatePercent}%`} />
                  <Chip size="small" label={`Mom Test pass ${momPassRate}%`} />
                  <Chip size="small" label={`Strong ICP fit ${strongFitRate}%`} />
                </Stack>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mb: 1 }}>
                  <TextField
                    label="Hard costs identified ($/hrs)"
                    size="small"
                    fullWidth
                    value={row.hardCostsIdentifiedNotes || ''}
                    disabled={busy}
                    onChange={(e) =>
                      updateFunnel(row.experimentId, {
                        hardCostsIdentifiedNotes: e.target.value,
                      })
                    }
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={Boolean(row.visualArtifactsSecured)}
                        onChange={(e) =>
                          updateFunnel(row.experimentId, {
                            visualArtifactsSecured: e.target.checked,
                          })
                        }
                      />
                    }
                    label="Visual artifacts secured"
                  />
                  <FormControl size="small" sx={{ minWidth: 140 }}>
                    <InputLabel id={`${row.experimentId}-decision-label`}>Decision</InputLabel>
                    <Select
                      id={ids.field(`${row.experimentId}-decision`)}
                      labelId={`${row.experimentId}-decision-label`}
                      label="Decision"
                      value={row.decision}
                      onChange={(e) => {
                        const decision = e.target.value as FunnelMetrics['decision'];
                        updateFunnel(row.experimentId, { decision });
                        if (decision === 'kill_pivot') {
                          void onReallocate(row.experimentId);
                        }
                      }}
                    >
                      <MenuItem value="in_progress">In progress</MenuItem>
                      <MenuItem value="scale_lock">Scale / lock</MenuItem>
                      <MenuItem value="lock">Lock</MenuItem>
                      <MenuItem value="hold">Hold</MenuItem>
                      <MenuItem value="kill_pivot">Kill / pivot</MenuItem>
                    </Select>
                  </FormControl>
                </Stack>
                <Typography variant="caption" color="text.secondary">
                  {problemValidationCopy.killPivotReallocateHint}
                </Typography>
              </AccordionDetails>
            </Accordion>
          );
        })}
      </Stack>

      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
        <Typography variant="subtitle1" fontWeight={700}>
          Interviews
        </Typography>
        <Button id={ids.field('add-interview')} size="small" variant="outlined" onClick={addInterview}>
          Add interview
        </Button>
      </Stack>

      <Stack spacing={1} sx={{ mb: 3 }}>
        {value.interviews.map((interview) => {
          const evidence =
            editingEvidence[interview.id] ||
            interview.extract.draft ||
            interview.evidence ||
            null;
          const checklist =
            checklists[interview.id] ||
            interview.qualityChecklist || {
              talkRatioBand: 'under_35' as const,
              noPitchAttestation: false,
              hasQuantifiedPastAnchor: false,
              networkTypeRecorded: true,
            };

          return (
            <Accordion
              key={interview.id}
              id={ids.field(`interview-${interview.id}`)}
              disableGutters
              sx={{ overflow: 'hidden' }}
            >
              <AccordionSummary
                sx={{
                  minWidth: 0,
                  '& .MuiAccordionSummary-content': { minWidth: 0, overflow: 'hidden', my: 1 },
                }}
              >
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={1}
                  alignItems={{ sm: 'center' }}
                  sx={{ width: '100%', minWidth: 0, pr: 1 }}
                >
                  <Typography
                    fontWeight={700}
                    sx={{
                      minWidth: 0,
                      maxWidth: { sm: '40%' },
                      overflowWrap: 'anywhere',
                      wordBreak: 'break-word',
                    }}
                  >
                    {interview.respondentAlias || 'Unnamed'} · {interview.experimentId}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{
                      flex: 1,
                      minWidth: 0,
                      overflowWrap: 'anywhere',
                      wordBreak: 'break-word',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {interviewSummaryLine(interview)}
                  </Typography>
                  <Chip
                    size="small"
                    color={interview.momTestPass ? 'success' : 'default'}
                    label={interview.momTestPass ? 'Mom Test Y' : 'Mom Test N'}
                    sx={{ flexShrink: 0 }}
                  />
                </Stack>
              </AccordionSummary>
              <AccordionDetails>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mb: 1 }}>
                  <TextField
                    id={ids.field(`${interview.id}-alias`)}
                    label="Respondent alias"
                    size="small"
                    value={interview.respondentAlias}
                    onChange={(e) =>
                      updateInterview(interview.id, { respondentAlias: e.target.value })
                    }
                  />
                  <FormControl size="small" sx={{ minWidth: 100 }}>
                    <InputLabel id={`${interview.id}-exp-label`}>Exp ID</InputLabel>
                    <Select
                      labelId={`${interview.id}-exp-label`}
                      label="Exp ID"
                      value={interview.experimentId}
                      onChange={(e) => {
                        const experimentId = e.target.value as InterviewRecord['experimentId'];
                        const idx = EXPERIMENT_IDS.indexOf(experimentId);
                        updateInterview(interview.id, {
                          experimentId,
                          segmentId: `ICP-0${idx + 1}`,
                        });
                      }}
                    >
                      {EXPERIMENT_IDS.map((id) => (
                        <MenuItem key={id} value={id}>
                          {id}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <FormControl size="small" sx={{ minWidth: 160 }}>
                    <InputLabel id={`${interview.id}-net-label`}>Network</InputLabel>
                    <Select
                      labelId={`${interview.id}-net-label`}
                      label="Network"
                      value={interview.networkType}
                      onChange={(e) =>
                        updateInterview(interview.id, {
                          networkType: e.target.value as InterviewRecord['networkType'],
                        })
                      }
                    >
                      <MenuItem value="cold_out_of_network">Cold / out-of-network</MenuItem>
                      <MenuItem value="warm">Warm</MenuItem>
                    </Select>
                  </FormControl>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={interview.artifactShared}
                        onChange={(e) =>
                          updateInterview(interview.id, { artifactShared: e.target.checked })
                        }
                      />
                    }
                    label="Artifact shared?"
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={interview.pilotOptIn}
                        onChange={(e) =>
                          updateInterview(interview.id, { pilotOptIn: e.target.checked })
                        }
                      />
                    }
                    label="Pilot / follow-up opt-in"
                  />
                </Stack>

                <TextField
                  id={ids.field(`${interview.id}-paste`)}
                  label={problemValidationCopy.boardPasteLabel}
                  value={interview.source.pastedText || ''}
                  onChange={(e) =>
                    updateInterview(interview.id, {
                      source: { ...interview.source, pastedText: e.target.value },
                    })
                  }
                  fullWidth
                  multiline
                  minRows={3}
                  sx={{ mb: 1 }}
                />
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                  {problemValidationCopy.boardUploadHint}
                </Typography>
                <Button
                  id={ids.field(`${interview.id}-upload`)}
                  component="label"
                  variant="outlined"
                  size="small"
                  disabled={busyId === interview.id}
                  sx={{ mb: 1 }}
                >
                  {problemValidationCopy.boardUploadLabel}
                  <input
                    type="file"
                    hidden
                    accept=".txt,.md,.vtt,.docx,.pdf,.csv,text/plain"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      setBusyId(interview.id);
                      void onUploadSource(interview.id, file).finally(() => setBusyId(null));
                    }}
                  />
                </Button>

                <Stack direction="row" spacing={1} sx={{ mb: 1 }} flexWrap="wrap" useFlexGap>
                  <Button
                    id={ids.field(`${interview.id}-extract`)}
                    size="small"
                    variant="contained"
                    disabled={busyId === interview.id}
                    onClick={() => {
                      setBusyId(interview.id);
                      void onExtract(interview.id).finally(() => setBusyId(null));
                    }}
                  >
                    {problemValidationCopy.boardExtractLabel}
                  </Button>
                </Stack>

                {evidence ? (
                  <Stack spacing={1} sx={{ mt: 1 }}>
                    <TextField
                      label="Meeting summary"
                      size="small"
                      fullWidth
                      value={evidence.meetingSummary || ''}
                      onChange={(e) =>
                        setEditingEvidence((prev) => ({
                          ...prev,
                          [interview.id]: {
                            ...evidence,
                            meetingSummary: e.target.value,
                            workaroundTools: evidence.workaroundTools || '',
                            verifiablePastAction: evidence.verifiablePastAction || '',
                            icpFit: evidence.icpFit || 'weak',
                            pitchLeakageHints: evidence.pitchLeakageHints || [],
                          },
                        }))
                      }
                    />
                    <TextField
                      label="Key insights"
                      size="small"
                      fullWidth
                      value={evidence.keyInsights || ''}
                      onChange={(e) =>
                        setEditingEvidence((prev) => ({
                          ...prev,
                          [interview.id]: {
                            ...evidence,
                            keyInsights: e.target.value,
                            meetingSummary: evidence.meetingSummary || '',
                            workaroundTools: evidence.workaroundTools || '',
                            verifiablePastAction: evidence.verifiablePastAction || '',
                            icpFit: evidence.icpFit || 'weak',
                            pitchLeakageHints: evidence.pitchLeakageHints || [],
                          },
                        }))
                      }
                    />
                    <TextField
                      label="Verifiable past action (what they actually did)"
                      size="small"
                      fullWidth
                      value={evidence.verifiablePastAction || ''}
                      onChange={(e) =>
                        setEditingEvidence((prev) => ({
                          ...prev,
                          [interview.id]: {
                            ...evidence,
                            verifiablePastAction: e.target.value,
                            meetingSummary: evidence.meetingSummary || '',
                            workaroundTools: evidence.workaroundTools || '',
                            icpFit: evidence.icpFit || 'weak',
                            pitchLeakageHints: evidence.pitchLeakageHints || [],
                          },
                        }))
                      }
                    />
                    <Stack direction="row" spacing={1}>
                      <TextField
                        label="Hard cost $"
                        size="small"
                        type="number"
                        value={evidence.hardCostUsd ?? ''}
                        onChange={(e) =>
                          setEditingEvidence((prev) => ({
                            ...prev,
                            [interview.id]: {
                              ...evidence,
                              meetingSummary: evidence.meetingSummary || '',
                              verifiablePastAction: evidence.verifiablePastAction || '',
                              workaroundTools: evidence.workaroundTools || '',
                              icpFit: evidence.icpFit || 'weak',
                              pitchLeakageHints: evidence.pitchLeakageHints || [],
                              hardCostUsd:
                                e.target.value === '' ? undefined : Number(e.target.value),
                            },
                          }))
                        }
                      />
                      <TextField
                        label="Hard hrs"
                        size="small"
                        type="number"
                        value={evidence.hardHours ?? ''}
                        onChange={(e) =>
                          setEditingEvidence((prev) => ({
                            ...prev,
                            [interview.id]: {
                              ...evidence,
                              meetingSummary: evidence.meetingSummary || '',
                              verifiablePastAction: evidence.verifiablePastAction || '',
                              workaroundTools: evidence.workaroundTools || '',
                              icpFit: evidence.icpFit || 'weak',
                              pitchLeakageHints: evidence.pitchLeakageHints || [],
                              hardHours:
                                e.target.value === '' ? undefined : Number(e.target.value),
                            },
                          }))
                        }
                      />
                      <TextField
                        label="Hard cost / time wasted (notes)"
                        size="small"
                        fullWidth
                        value={evidence.hardCostNotes || ''}
                        onChange={(e) =>
                          setEditingEvidence((prev) => ({
                            ...prev,
                            [interview.id]: {
                              ...evidence,
                              meetingSummary: evidence.meetingSummary || '',
                              verifiablePastAction: evidence.verifiablePastAction || '',
                              workaroundTools: evidence.workaroundTools || '',
                              icpFit: evidence.icpFit || 'weak',
                              pitchLeakageHints: evidence.pitchLeakageHints || [],
                              hardCostNotes: e.target.value,
                            },
                          }))
                        }
                      />
                    </Stack>
                    <TextField
                      label="ICP / segment tag"
                      size="small"
                      value={interview.segmentId}
                      onChange={(e) =>
                        updateInterview(interview.id, { segmentId: e.target.value })
                      }
                    />
                    <TextField
                      label="Current workaround / tool used"
                      size="small"
                      fullWidth
                      value={evidence.workaroundTools || ''}
                      onChange={(e) =>
                        setEditingEvidence((prev) => ({
                          ...prev,
                          [interview.id]: {
                            ...evidence,
                            meetingSummary: evidence.meetingSummary || '',
                            verifiablePastAction: evidence.verifiablePastAction || '',
                            icpFit: evidence.icpFit || 'weak',
                            pitchLeakageHints: evidence.pitchLeakageHints || [],
                            workaroundTools: e.target.value,
                          },
                        }))
                      }
                    />
                    <TextField
                      label="Key quote (verbatim)"
                      size="small"
                      fullWidth
                      value={evidence.verbatimQuote || ''}
                      onChange={(e) =>
                        setEditingEvidence((prev) => ({
                          ...prev,
                          [interview.id]: {
                            ...evidence,
                            meetingSummary: evidence.meetingSummary || '',
                            verifiablePastAction: evidence.verifiablePastAction || '',
                            workaroundTools: evidence.workaroundTools || '',
                            icpFit: evidence.icpFit || 'weak',
                            pitchLeakageHints: evidence.pitchLeakageHints || [],
                            verbatimQuote: e.target.value,
                          },
                        }))
                      }
                    />
                    <TextField
                      label="Next steps / action item"
                      size="small"
                      fullWidth
                      value={interview.nextStepNotes || ''}
                      onChange={(e) =>
                        updateInterview(interview.id, { nextStepNotes: e.target.value })
                      }
                    />
                    <FormControl size="small" sx={{ maxWidth: 220 }}>
                      <InputLabel id={`${interview.id}-fit-label`}>ICP fit</InputLabel>
                      <Select
                        labelId={`${interview.id}-fit-label`}
                        label="ICP fit"
                        value={evidence.icpFit || 'weak'}
                        onChange={(e) =>
                          setEditingEvidence((prev) => ({
                            ...prev,
                            [interview.id]: {
                              ...evidence,
                              meetingSummary: evidence.meetingSummary || '',
                              verifiablePastAction: evidence.verifiablePastAction || '',
                              workaroundTools: evidence.workaroundTools || '',
                              pitchLeakageHints: evidence.pitchLeakageHints || [],
                              icpFit: e.target.value as MomTestEvidenceFields['icpFit'],
                            },
                          }))
                        }
                      >
                        <MenuItem value="strong">Strong</MenuItem>
                        <MenuItem value="weak">Weak</MenuItem>
                        <MenuItem value="disqualified">Disqualified</MenuItem>
                        <MenuItem value="invalid">Invalid</MenuItem>
                      </Select>
                    </FormControl>

                    <Typography variant="subtitle2">Mom Test checklist</Typography>
                    <FormControl size="small" sx={{ maxWidth: 220 }}>
                      <InputLabel id={`${interview.id}-talk-label`}>Talk ratio</InputLabel>
                      <Select
                        labelId={`${interview.id}-talk-label`}
                        label="Talk ratio"
                        value={checklist.talkRatioBand}
                        onChange={(e) =>
                          setChecklists((prev) => ({
                            ...prev,
                            [interview.id]: {
                              ...checklist,
                              talkRatioBand: e.target
                                .value as ManualQualityChecklist['talkRatioBand'],
                            },
                          }))
                        }
                      >
                        <MenuItem value="under_35">Under 35%</MenuItem>
                        <MenuItem value="35_to_50">35–50% (warn)</MenuItem>
                        <MenuItem value="over_50">Over 50% (fail)</MenuItem>
                      </Select>
                    </FormControl>
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={checklist.noPitchAttestation}
                          onChange={(e) =>
                            setChecklists((prev) => ({
                              ...prev,
                              [interview.id]: {
                                ...checklist,
                                noPitchAttestation: e.target.checked,
                              },
                            }))
                          }
                        />
                      }
                      label="No pitch / no hypotheticals"
                    />
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={checklist.hasQuantifiedPastAnchor}
                          onChange={(e) =>
                            setChecklists((prev) => ({
                              ...prev,
                              [interview.id]: {
                                ...checklist,
                                hasQuantifiedPastAnchor: e.target.checked,
                              },
                            }))
                          }
                        />
                      }
                      label="≥1 quantified past anchor"
                    />
                    <Button
                      id={ids.field(`${interview.id}-confirm`)}
                      variant="contained"
                      size="small"
                      disabled={busyId === interview.id}
                      onClick={() => {
                        const nextEvidence =
                          editingEvidence[interview.id] ||
                          interview.extract.draft ||
                          interview.evidence;
                        if (!nextEvidence?.meetingSummary || !nextEvidence.verifiablePastAction) {
                          return;
                        }
                        setBusyId(interview.id);
                        void onConfirmEvidence({
                          interviewId: interview.id,
                          evidence: {
                            ...nextEvidence,
                            workaroundTools: nextEvidence.workaroundTools || '',
                            pitchLeakageHints: nextEvidence.pitchLeakageHints || [],
                          },
                          qualityChecklist: {
                            ...checklist,
                            networkTypeRecorded: true,
                          },
                        }).finally(() => setBusyId(null));
                      }}
                    >
                      {problemValidationCopy.boardConfirmEvidenceLabel}
                    </Button>
                  </Stack>
                ) : null}
              </AccordionDetails>
            </Accordion>
          );
        })}
      </Stack>

      <Stack direction="row" spacing={1.5} justifyContent="flex-end" flexWrap="wrap" useFlexGap>
        <Button id={ids.back} variant="outlined" onClick={onBack}>
          Back
        </Button>
        <Button id={ids.field('save')} variant="outlined" disabled={busy} onClick={onSave}>
          {problemValidationCopy.saveDraftLabel}
        </Button>
        <Button id={ids.continue} variant="contained" disabled={busy} onClick={onLock}>
          {locked
            ? problemValidationCopy.proceedToSynthesis
            : problemValidationCopy.lockBoardLabel}
        </Button>
      </Stack>
    </Box>
  );
}
