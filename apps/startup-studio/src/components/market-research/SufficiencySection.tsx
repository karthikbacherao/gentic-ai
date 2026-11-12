'use client';

import * as React from 'react';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { marketResearchCopy, marketResearchIds } from '@/cms/market-research';
import { ConfidenceBarsChart } from '@/components/market-research/charts/ConfidenceBarsChart';
import type {
  ManualTask,
  PrimaryLogDraft,
} from '@/lib/market-research/artifacts/primary-log-schema';

type Props = {
  value: PrimaryLogDraft;
  locked: boolean;
  saving: boolean;
  onChange: (next: PrimaryLogDraft) => void;
  onSave: () => void;
  onLock: () => void;
  onBack: () => void;
};

const TASK_LABEL: Record<ManualTask['type'], string> = {
  bottom_up_account_count: 'Bottom-up account count',
  baseline_status_quo_spend: 'Baseline status-quo spend',
  search_demand_intent: 'Search demand (optional)',
};

export function SufficiencySection({
  value,
  locked,
  saving,
  onChange,
  onSave,
  onLock,
  onBack,
}: Props) {
  const ids = marketResearchIds.section('sufficiency');
  const tasks = value.tasks || [];
  const autoPass = tasks.length === 0 && (value.confidenceAfterPct ?? 0) >= 70;

  function patchTask(taskId: string, patch: Partial<ManualTask>) {
    onChange({
      ...value,
      tasks: tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)),
    });
  }

  function patchResult(taskId: string, resultPatch: NonNullable<ManualTask['result']>) {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    patchTask(taskId, {
      result: { ...(task.result || { attachmentRefs: [] }), ...resultPatch },
      status: task.status === 'pending' ? 'in_progress' : task.status,
    });
  }

  return (
    <Stack id={ids.form} spacing={2.5}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} flexWrap="wrap">
        <Typography variant="h5" fontWeight={700}>
          Data Sufficiency Gate
        </Typography>
        <Chip
          size="small"
          color={locked ? 'success' : autoPass ? 'success' : 'warning'}
          label={
            locked
              ? 'LOCKED'
              : autoPass
                ? marketResearchCopy.sufficiencyAutoPassChip
                : marketResearchCopy.sufficiencyTasksChip
          }
        />
      </Stack>

      <Typography variant="body2" color="text.secondary">
        {marketResearchCopy.sufficiencyHelp}
      </Typography>

      {autoPass ? (
        <Alert severity="success" id={ids.field('auto-pass')}>
          {marketResearchCopy.sufficiencyAutoPassBody}
        </Alert>
      ) : (
        <Alert severity="info" id={ids.field('tasks-intro')}>
          {marketResearchCopy.sufficiencyTasksIntro}
        </Alert>
      )}

      <Typography variant="subtitle1" fontWeight={700}>
        Confidence before → after
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Before: {value.confidenceBeforePct ?? '—'}% · After: {value.confidenceAfterPct ?? '—'}%
      </Typography>
      <ConfidenceBarsChart
        id={ids.field('confidence-chart')}
        ariaLabel={marketResearchCopy.confidenceAria}
        rows={value.mergedVariableConfidence || []}
        overallConfidencePct={value.confidenceAfterPct}
        caption={marketResearchCopy.sufficiencyConfidenceCaption}
      />

      {tasks.map((task) => (
        <Accordion key={task.id} id={ids.field(task.id)} defaultExpanded disableGutters>
          <AccordionSummary>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
              <Typography fontWeight={700}>{TASK_LABEL[task.type]}</Typography>
              <Chip size="small" label={task.status} />
            </Stack>
          </AccordionSummary>
          <AccordionDetails>
            <Stack spacing={2}>
              <Typography variant="body2">{task.instructions}</Typography>
              <Typography variant="caption" color="text.secondary">
                Tools: {(task.recommendedTools || []).join(' · ')}
              </Typography>

              {(task.instruments || []).map((inst, i) => (
                <Accordion key={`${task.id}-inst-${i}`} variant="outlined" disableGutters>
                  <AccordionSummary>
                    <Typography variant="body2" fontWeight={600}>
                      {inst.title}
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Typography
                      variant="body2"
                      component="pre"
                      sx={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', m: 0 }}
                    >
                      {inst.body}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                      Default: {inst.defaultTool}
                      {inst.optionalPaidUpgrade ? ` · Optional: ${inst.optionalPaidUpgrade}` : ''}
                    </Typography>
                    <Button
                      size="small"
                      sx={{ mt: 1 }}
                      onClick={() => void navigator.clipboard?.writeText(inst.body)}
                    >
                      {marketResearchCopy.copyInstrumentLabel}
                    </Button>
                  </AccordionDetails>
                </Accordion>
              ))}

              {!locked ? (
                <Stack spacing={1.5}>
                  <TextField
                    select
                    size="small"
                    label="Task status"
                    value={task.status}
                    disabled={locked}
                    onChange={(e) =>
                      patchTask(task.id, {
                        status: e.target.value as ManualTask['status'],
                      })
                    }
                    id={ids.field(`${task.id}-status`)}
                  >
                    <MenuItem value="pending">Pending</MenuItem>
                    <MenuItem value="in_progress">In progress</MenuItem>
                    <MenuItem value="done">Done</MenuItem>
                    <MenuItem value="skipped">Skipped</MenuItem>
                  </TextField>

                  {task.type === 'bottom_up_account_count' ? (
                    <>
                      <TextField
                        size="small"
                        type="number"
                        label="Verified total accounts"
                        value={task.result?.verifiedTotalAccounts ?? ''}
                        onChange={(e) =>
                          patchResult(task.id, {
                            attachmentRefs: task.result?.attachmentRefs || [],
                            verifiedTotalAccounts: e.target.value
                              ? Number(e.target.value)
                              : undefined,
                          })
                        }
                        id={ids.field(`${task.id}-accounts`)}
                      />
                      <TextField
                        size="small"
                        type="number"
                        label="Verified buyer leads (optional)"
                        value={task.result?.verifiedBuyerLeads ?? ''}
                        onChange={(e) =>
                          patchResult(task.id, {
                            attachmentRefs: task.result?.attachmentRefs || [],
                            verifiedBuyerLeads: e.target.value
                              ? Number(e.target.value)
                              : undefined,
                          })
                        }
                        id={ids.field(`${task.id}-leads`)}
                      />
                    </>
                  ) : null}

                  {task.type === 'baseline_status_quo_spend' ? (
                    <>
                      <TextField
                        size="small"
                        type="number"
                        label="Status-quo annual cost (USD)"
                        value={task.result?.statusQuoAnnualCostUsd ?? ''}
                        onChange={(e) =>
                          patchResult(task.id, {
                            attachmentRefs: task.result?.attachmentRefs || [],
                            statusQuoAnnualCostUsd: e.target.value
                              ? Number(e.target.value)
                              : undefined,
                          })
                        }
                        id={ids.field(`${task.id}-spend`)}
                      />
                      <TextField
                        size="small"
                        multiline
                        minRows={2}
                        label="Method notes"
                        value={task.result?.spendMethodNotes ?? ''}
                        onChange={(e) =>
                          patchResult(task.id, {
                            attachmentRefs: task.result?.attachmentRefs || [],
                            spendMethodNotes: e.target.value,
                          })
                        }
                        id={ids.field(`${task.id}-notes`)}
                      />
                    </>
                  ) : null}

                  {task.type === 'search_demand_intent' ? (
                    <>
                      <TextField
                        size="small"
                        type="number"
                        label="Monthly search volume"
                        value={task.result?.monthlySearchVolume ?? ''}
                        onChange={(e) =>
                          patchResult(task.id, {
                            attachmentRefs: task.result?.attachmentRefs || [],
                            monthlySearchVolume: e.target.value
                              ? Number(e.target.value)
                              : undefined,
                          })
                        }
                        id={ids.field(`${task.id}-volume`)}
                      />
                      <TextField
                        select
                        size="small"
                        label="Trajectory"
                        value={task.result?.searchTrajectory ?? ''}
                        onChange={(e) =>
                          patchResult(task.id, {
                            attachmentRefs: task.result?.attachmentRefs || [],
                            searchTrajectory: e.target.value
                              ? (e.target.value as 'rising' | 'flat' | 'declining')
                              : undefined,
                          })
                        }
                        id={ids.field(`${task.id}-trajectory`)}
                      >
                        <MenuItem value="">—</MenuItem>
                        <MenuItem value="rising">Rising</MenuItem>
                        <MenuItem value="flat">Flat</MenuItem>
                        <MenuItem value="declining">Declining</MenuItem>
                      </TextField>
                    </>
                  ) : null}

                  <TaskAttachmentUpload
                    taskId={task.id}
                    fieldId={ids.field(`${task.id}-upload`)}
                    attachmentRefs={task.result?.attachmentRefs || []}
                    onUploaded={(uploadId) => {
                      const refs = [...(task.result?.attachmentRefs || []), uploadId];
                      patchResult(task.id, {
                        attachmentRefs: refs,
                      });
                    }}
                  />
                </Stack>
              ) : null}
            </Stack>
          </AccordionDetails>
        </Accordion>
      ))}

      {tasks.some((t) => (t.result?.attachmentRefs || []).length > 0) ? (
        <Typography variant="caption" color="text.secondary">
          Attachments are stored as upload ids on each task result (`attachmentRefs`).
        </Typography>
      ) : null}

      <Stack direction="row" spacing={1.5} justifyContent="flex-end" flexWrap="wrap" useFlexGap>
        <Button id={ids.back} variant="outlined" onClick={onBack} disabled={saving}>
          Back
        </Button>
        {!locked ? (
          <Button id={ids.field('save')} variant="outlined" disabled={saving} onClick={onSave}>
            {marketResearchCopy.saveDraftLabel}
          </Button>
        ) : null}
        <Button
          id={ids.continue}
          variant="contained"
          disabled={saving}
          onClick={onLock}
        >
          {locked
            ? marketResearchCopy.proceedToSizing
            : marketResearchCopy.lockSufficiencyLabel}
        </Button>
      </Stack>
    </Stack>
  );
}

function TaskAttachmentUpload({
  taskId,
  fieldId,
  attachmentRefs,
  onUploaded,
}: {
  taskId: string;
  fieldId: string;
  attachmentRefs: string[];
  onUploaded: (uploadId: string) => void;
}) {
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const inputId = `${fieldId}-input`;

  async function handleFile(file: File | null) {
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const body = new FormData();
      body.append('file', file);
      body.append('taskId', taskId);
      const response = await fetch('/api/market-research/uploads', {
        method: 'POST',
        body,
        credentials: 'same-origin',
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        upload?: { id: string; filename: string };
      } | null;
      if (!response.ok || !data?.upload) {
        setError(data?.error || 'Upload failed');
        return;
      }
      onUploaded(data.upload.id);
    } catch {
      setError('Network error during upload');
    } finally {
      setUploading(false);
    }
  }

  return (
    <Box
      sx={{
        border: '1px dashed',
        borderColor: error ? 'error.main' : 'divider',
        borderRadius: 1,
        p: 1.5,
      }}
    >
      <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
        {marketResearchCopy.attachmentUploadHint}
      </Typography>
      <Button component="label" size="small" variant="outlined" disabled={uploading} htmlFor={inputId}>
        {uploading ? 'Uploading…' : marketResearchCopy.attachmentUploadLabel}
        <input
          id={inputId}
          type="file"
          hidden
          accept=".csv,.png,.jpg,.jpeg,.webp,.pdf,.txt"
          onChange={(e) => void handleFile(e.target.files?.[0] ?? null)}
        />
      </Button>
      {attachmentRefs.length ? (
        <Typography variant="caption" display="block" sx={{ mt: 1 }}>
          {marketResearchCopy.attachmentUploadedPrefix}: {attachmentRefs.join(', ')}
        </Typography>
      ) : null}
      {error ? (
        <Alert severity="error" sx={{ mt: 1 }}>
          {error}
        </Alert>
      ) : null}
    </Box>
  );
}
