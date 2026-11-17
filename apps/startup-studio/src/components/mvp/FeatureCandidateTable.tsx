'use client';

import * as React from 'react';
import Button from '@mui/material/Button';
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
import { mvpCopy, type MvpFeaturePriorityMode } from '@/cms/mvp-scoping';
import { daysToCredits } from '@/lib/mvp/budget/credits';
import type { FeatureCandidate } from '@/lib/mvp/artifacts/schemas';

type Props = {
  features: FeatureCandidate[];
  locked?: boolean;
  showRiskScores?: boolean;
  /**
   * `must_nice` (default): single Priority column — P0 Must have / P1 Nice to have / P2 Backlog.
   * `moscow`: keep MoSCoW + legacy Pri for pathways that opt in (Ruthless can still use must_nice).
   */
  priorityMode?: MvpFeaturePriorityMode;
  /** Optional heading shown beside the Edit toggle. */
  title?: string;
  /** Start in edit mode (e.g. empty draft). Defaults to readable. */
  defaultEditing?: boolean;
  /** Hide the Edit toggle (always readable). */
  readOnly?: boolean;
  /**
   * Show delivery Mode (software / concierge / hybrid).
   * Off by default — enable in Refine when using Wizard-of-Oz / Concierge.
   */
  showDeliveryMode?: boolean;
  onChange?: (features: FeatureCandidate[]) => void;
};

/** Unified priority for default pathways — drives both `pri` and `moscow`. */
export const UNIFIED_PRIORITY = [
  { value: 'P0', label: 'P0 · Must have', pri: 'P0' as const, moscow: 'must' as const },
  { value: 'P1', label: 'P1 · Nice to have', pri: 'P1' as const, moscow: 'should' as const },
  { value: 'P2', label: 'P2 · Backlog / Future', pri: 'P2' as const, moscow: 'could' as const },
] as const;

export type UnifiedPriorityValue = (typeof UNIFIED_PRIORITY)[number]['value'];

const SEV = ['Sev-1', 'Sev-2', 'Sev-3', 'Sev-4'] as const;
const MOSCOW = [
  { value: 'must', label: 'Must' },
  { value: 'should', label: 'Should' },
  { value: 'could', label: 'Could' },
  { value: 'wont', label: "Won't" },
] as const;
const LEGACY_PRI = ['P0', 'P1', 'P2', 'P3'] as const;
const MODE = ['software', 'concierge', 'hybrid'] as const;
const RELEASE = ['v1.0', 'v1.1', 'v2.0'] as const;

export function toUnifiedPriority(f: Pick<FeatureCandidate, 'pri' | 'moscow'>): UnifiedPriorityValue {
  if (f.pri === 'P0' || f.moscow === 'must') return 'P0';
  if (f.pri === 'P1' || f.moscow === 'should') return 'P1';
  return 'P2';
}

export function applyUnifiedPriority(
  f: FeatureCandidate,
  value: UnifiedPriorityValue,
): FeatureCandidate {
  const meta = UNIFIED_PRIORITY.find((p) => p.value === value) || UNIFIED_PRIORITY[2];
  return {
    ...f,
    pri: meta.pri,
    moscow: meta.moscow,
    scopeSignal: meta.value === 'P0' ? 'keep' : 'challenge',
    targetRelease:
      meta.value === 'P0' ? 'v1.0' : meta.value === 'P1' ? 'v1.1' : 'v2.0',
  };
}

export function unifiedLabel(f: FeatureCandidate): string {
  const value = toUnifiedPriority(f);
  return UNIFIED_PRIORITY.find((p) => p.value === value)?.label || value;
}

function nextFeatId(features: FeatureCandidate[]): string {
  let max = 0;
  for (const f of features) {
    const match = /^FEAT-(\d+)$/i.exec(f.featId.trim());
    if (match) max = Math.max(max, Number(match[1]));
  }
  return `FEAT-${String(max + 1).padStart(2, '0')}`;
}

export function createBlankFeature(features: FeatureCandidate[] = []): FeatureCandidate {
  const effortDays = 3;
  return {
    featId: nextFeatId(features),
    name: '',
    upstreamIds: [],
    valueSummary: '',
    effortDays,
    effortCredits: daysToCredits(effortDays),
    deliveryMode: 'software',
    moscow: 'must',
    pri: 'P0',
    sev: 'Sev-2',
    targetRelease: 'v1.0',
    journeyIds: [],
    scopeSignal: 'keep',
  };
}

/** Dense table fields — keep text readable when columns compress. */
const fieldSx = {
  bgcolor: 'background.paper',
  '& .MuiInputBase-input': {
    color: 'text.primary',
    WebkitTextFillColor: 'unset',
    py: 0.75,
  },
  '& .MuiSelect-select': {
    color: 'text.primary',
    WebkitTextFillColor: 'unset',
  },
} as const;

function cellText(children: React.ReactNode, opts?: { strong?: boolean }) {
  return (
    <Typography
      variant="body2"
      color="text.primary"
      fontWeight={opts?.strong ? 600 : 400}
      sx={{ wordBreak: 'break-word' }}
    >
      {children}
    </Typography>
  );
}

export function FeatureCandidateTable({
  features,
  locked,
  showRiskScores,
  priorityMode = 'must_nice',
  title,
  defaultEditing = false,
  readOnly,
  showDeliveryMode = false,
  onChange,
}: Props) {
  const canEdit = Boolean(onChange) && !locked && !readOnly;
  const [editing, setEditing] = React.useState(
    Boolean(defaultEditing && canEdit) || (canEdit && features.length === 0),
  );

  React.useEffect(() => {
    if (!canEdit) setEditing(false);
  }, [canEdit]);

  React.useEffect(() => {
    if (canEdit && features.length === 0) setEditing(true);
  }, [canEdit, features.length]);

  const showEdit = canEdit && editing;

  const update = (featId: string, patch: Partial<FeatureCandidate>) => {
    if (!onChange || !showEdit) return;
    onChange(
      features.map((f) => {
        if (f.featId !== featId) return f;
        const next = { ...f, ...patch };
        if (patch.effortDays !== undefined) {
          next.effortCredits = daysToCredits(patch.effortDays);
        }
        return next;
      }),
    );
  };

  const setUnified = (featId: string, value: UnifiedPriorityValue) => {
    if (!onChange || !showEdit) return;
    onChange(
      features.map((f) => (f.featId === featId ? applyUnifiedPriority(f, value) : f)),
    );
  };

  const addFeature = () => {
    if (!onChange || !canEdit) return;
    setEditing(true);
    onChange([...features, createBlankFeature(features)]);
  };

  const removeFeature = (featId: string) => {
    if (!onChange || !showEdit) return;
    onChange(features.filter((f) => f.featId !== featId));
  };

  const useUnified = priorityMode !== 'moscow';

  return (
    <Stack spacing={1.25}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1}
        alignItems={{ sm: 'center' }}
        justifyContent="space-between"
      >
        {title ? (
          <Typography variant="h6" fontWeight={700}>
            {title}
          </Typography>
        ) : (
          <span />
        )}
        {canEdit ? (
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {features.length > 0 ? (
              <Button
                size="small"
                variant={showEdit ? 'outlined' : 'contained'}
                onClick={() => setEditing((v) => !v)}
                sx={{ flexShrink: 0 }}
              >
                {showEdit ? mvpCopy.doneEditingFeatures : mvpCopy.editFeatures}
              </Button>
            ) : null}
            <Button
              size="small"
              variant="outlined"
              onClick={addFeature}
              sx={{ flexShrink: 0 }}
            >
              {mvpCopy.addFeature}
            </Button>
          </Stack>
        ) : null}
      </Stack>

      {!features.length ? (
        <Stack spacing={1.5} alignItems="flex-start">
          <Typography variant="body2" color="text.secondary">
            {mvpCopy.emptyFeaturesHint}
          </Typography>
          {canEdit ? (
            <Button size="small" variant="contained" onClick={addFeature}>
              {mvpCopy.addFeature}
            </Button>
          ) : null}
        </Stack>
      ) : (
        <TableContainer component={Paper} variant="outlined" sx={{ overflowX: 'auto' }}>
          <Table
            size="small"
            aria-label="Feature candidates"
            sx={{ minWidth: showDeliveryMode ? 980 : 860 }}
          >
            <TableHead>
              <TableRow>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>ID</TableCell>
                <TableCell sx={{ minWidth: 220 }}>Name</TableCell>
                {useUnified ? (
                  <TableCell sx={{ minWidth: 190 }}>Priority</TableCell>
                ) : (
                  <>
                    <TableCell>Pri</TableCell>
                    <TableCell sx={{ minWidth: 120 }}>MoSCoW</TableCell>
                  </>
                )}
                <TableCell sx={{ minWidth: 120 }}>Sev</TableCell>
                <TableCell sx={{ minWidth: 104 }}>Days</TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>Credits</TableCell>
                {showDeliveryMode ? <TableCell sx={{ minWidth: 120 }}>Mode</TableCell> : null}
                <TableCell sx={{ minWidth: 96 }}>Release</TableCell>
                {showRiskScores ? <TableCell>Risks (V/U/F/Vi)</TableCell> : null}
                {showEdit ? <TableCell width={88} /> : null}
              </TableRow>
            </TableHead>
            <TableBody>
              {features.map((f) => (
                <TableRow key={f.featId}>
                  <TableCell sx={{ verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                    {cellText(f.featId, { strong: true })}
                  </TableCell>
                  <TableCell sx={{ minWidth: 220, maxWidth: 360, verticalAlign: 'middle' }}>
                    {showEdit ? (
                      <TextField
                        size="small"
                        fullWidth
                        variant="outlined"
                        value={f.name ?? ''}
                        placeholder="Feature name"
                        onChange={(e) => update(f.featId, { name: e.target.value })}
                        sx={fieldSx}
                        inputProps={{ 'aria-label': `${f.featId} name` }}
                      />
                    ) : (
                      cellText(f.name || '—')
                    )}
                  </TableCell>

                  {useUnified ? (
                    <TableCell sx={{ minWidth: 190, verticalAlign: 'middle' }}>
                      {showEdit ? (
                        <TextField
                          select
                          size="small"
                          fullWidth
                          variant="outlined"
                          value={toUnifiedPriority(f)}
                          onChange={(e) =>
                            setUnified(f.featId, e.target.value as UnifiedPriorityValue)
                          }
                          sx={fieldSx}
                          inputProps={{ 'aria-label': `${f.featId} priority` }}
                        >
                          {UNIFIED_PRIORITY.map((p) => (
                            <MenuItem key={p.value} value={p.value}>
                              {p.label}
                            </MenuItem>
                          ))}
                        </TextField>
                      ) : (
                        cellText(unifiedLabel(f))
                      )}
                    </TableCell>
                  ) : (
                    <>
                      <TableCell sx={{ verticalAlign: 'middle' }}>
                        {showEdit ? (
                          <TextField
                            select
                            size="small"
                            variant="outlined"
                            value={f.pri}
                            onChange={(e) =>
                              update(f.featId, { pri: e.target.value as FeatureCandidate['pri'] })
                            }
                            sx={{ ...fieldSx, minWidth: 72 }}
                          >
                            {LEGACY_PRI.map((p) => (
                              <MenuItem key={p} value={p}>
                                {p}
                              </MenuItem>
                            ))}
                          </TextField>
                        ) : (
                          cellText(f.pri)
                        )}
                      </TableCell>
                      <TableCell sx={{ minWidth: 120, verticalAlign: 'middle' }}>
                        {showEdit ? (
                          <TextField
                            select
                            size="small"
                            fullWidth
                            variant="outlined"
                            value={f.moscow}
                            onChange={(e) =>
                              update(f.featId, {
                                moscow: e.target.value as FeatureCandidate['moscow'],
                              })
                            }
                            sx={fieldSx}
                          >
                            {MOSCOW.map((m) => (
                              <MenuItem key={m.value} value={m.value}>
                                {m.label}
                              </MenuItem>
                            ))}
                          </TextField>
                        ) : (
                          cellText(MOSCOW.find((m) => m.value === f.moscow)?.label || f.moscow)
                        )}
                      </TableCell>
                    </>
                  )}

                  <TableCell sx={{ minWidth: 120, verticalAlign: 'middle' }}>
                    {showEdit ? (
                      <TextField
                        select
                        size="small"
                        variant="outlined"
                        value={f.sev}
                        onChange={(e) =>
                          update(f.featId, { sev: e.target.value as FeatureCandidate['sev'] })
                        }
                        sx={{ ...fieldSx, minWidth: 112 }}
                      >
                        {SEV.map((s) => (
                          <MenuItem key={s} value={s}>
                            {s}
                          </MenuItem>
                        ))}
                      </TextField>
                    ) : (
                      cellText(f.sev)
                    )}
                  </TableCell>
                  <TableCell sx={{ minWidth: 104, width: 112, verticalAlign: 'middle' }}>
                    {showEdit ? (
                      <TextField
                        type="number"
                        size="small"
                        variant="outlined"
                        value={Number.isFinite(f.effortDays) ? f.effortDays : ''}
                        onChange={(e) =>
                          update(f.featId, { effortDays: Number(e.target.value) || 0 })
                        }
                        sx={{
                          ...fieldSx,
                          width: 96,
                          '& input[type=number]': {
                            MozAppearance: 'textfield',
                            textAlign: 'right',
                            fontWeight: 600,
                          },
                          '& input[type=number]::-webkit-outer-spin-button, & input[type=number]::-webkit-inner-spin-button':
                            {
                              WebkitAppearance: 'none',
                              margin: 0,
                            },
                        }}
                        inputProps={{
                          min: 0,
                          max: 90,
                          step: 1,
                          'aria-label': `${f.featId} effort days`,
                        }}
                      />
                    ) : (
                      cellText(f.effortDays, { strong: true })
                    )}
                  </TableCell>
                  <TableCell sx={{ verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                    {cellText(f.effortCredits)}
                  </TableCell>
                  {showDeliveryMode ? (
                    <TableCell sx={{ minWidth: 120, verticalAlign: 'middle' }}>
                      {showEdit ? (
                        <TextField
                          select
                          size="small"
                          fullWidth
                          variant="outlined"
                          value={f.deliveryMode}
                          onChange={(e) =>
                            update(f.featId, {
                              deliveryMode: e.target.value as FeatureCandidate['deliveryMode'],
                            })
                          }
                          sx={fieldSx}
                        >
                          {MODE.map((m) => (
                            <MenuItem key={m} value={m}>
                              {m}
                            </MenuItem>
                          ))}
                        </TextField>
                      ) : (
                        cellText(f.deliveryMode)
                      )}
                    </TableCell>
                  ) : null}
                  <TableCell sx={{ minWidth: 96, verticalAlign: 'middle' }}>
                    {showEdit ? (
                      <TextField
                        select
                        size="small"
                        fullWidth
                        variant="outlined"
                        value={f.targetRelease}
                        onChange={(e) =>
                          update(f.featId, {
                            targetRelease: e.target.value as FeatureCandidate['targetRelease'],
                          })
                        }
                        sx={fieldSx}
                      >
                        {RELEASE.map((r) => (
                          <MenuItem key={r} value={r}>
                            {r}
                          </MenuItem>
                        ))}
                      </TextField>
                    ) : (
                      cellText(f.targetRelease)
                    )}
                  </TableCell>
                  {showRiskScores ? (
                    <TableCell sx={{ verticalAlign: 'middle' }}>
                      {cellText(
                        f.riskScores
                          ? `${f.riskScores.value}/${f.riskScores.usability}/${f.riskScores.feasibility}/${f.riskScores.viability}`
                          : '—',
                      )}
                    </TableCell>
                  ) : null}
                  {showEdit ? (
                    <TableCell sx={{ verticalAlign: 'middle' }}>
                      <Button
                        size="small"
                        color="inherit"
                        onClick={() => removeFeature(f.featId)}
                        aria-label={`Remove ${f.featId}`}
                      >
                        {mvpCopy.removeFeature}
                      </Button>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {canEdit && features.length > 0 ? (
        <Button size="small" variant="text" onClick={addFeature} sx={{ alignSelf: 'flex-start' }}>
          {mvpCopy.addFeature}
        </Button>
      ) : null}
    </Stack>
  );
}
