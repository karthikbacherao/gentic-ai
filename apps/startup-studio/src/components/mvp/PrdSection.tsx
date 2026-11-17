'use client';

import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { mvpCopy, pathwayFeaturePriorityMode } from '@/cms/mvp-scoping';
import type { PrdDraft } from '@/lib/mvp/artifacts/schemas';
import { FeatureCandidateTable } from './FeatureCandidateTable';
import { JourneyReadableList } from './JourneyReadableList';
import { MvpActionPage } from './MvpActionPage';
import { PrdReadableReport } from './PrdReadableReport';

type Props = {
  draft: PrdDraft;
  locked?: boolean;
  outcomeView?: boolean;
  onChange?: (draft: PrdDraft) => void;
};

function normalizePrdStep(
  step: PrdDraft['processStep'],
): 'release_goals' | 'approve_features' {
  if (step === 'approve_features' || step === 'validate' || step === 'lock') {
    return 'approve_features';
  }
  return 'release_goals';
}

export function PrdSection({ draft, locked, outcomeView, onChange }: Props) {
  const canEdit = Boolean(onChange) && !locked && !outcomeView;
  const step = normalizePrdStep(draft.processStep);

  if (outcomeView || locked) {
    return (
      <Stack spacing={3} id="launchos-mvp-prd-form">
        <PrdReadableReport draft={draft} />
      </Stack>
    );
  }

  if (step === 'approve_features') {
    return (
      <Stack spacing={3} id="launchos-mvp-prd-form">
        <MvpActionPage
          title="Approve the feature list"
          description="Confirm the master feature table that will ship in this release. Adjust only if Refine left something wrong — this is the last edit before lock."
          callToAction="Review the table, then lock the Final PRD."
        >
          <JourneyReadableList journeys={draft.journeys} title="Approved user journeys" />
          <FeatureCandidateTable
            title="Master feature table"
            features={draft.features}
            locked={locked}
            readOnly={!canEdit}
            priorityMode={pathwayFeaturePriorityMode(draft.pathwayId)}
            onChange={
              onChange && canEdit
                ? (features) => onChange({ ...draft, features })
                : undefined
            }
          />
          <Stack spacing={0.5}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={Boolean(draft.bypassLandingPromiseCheck)}
                  disabled={!canEdit}
                  onChange={(e) =>
                    onChange?.({
                      ...draft,
                      bypassLandingPromiseCheck: e.target.checked,
                    })
                  }
                />
              }
              label={mvpCopy.bypassLandingPromiseCheck}
            />
            <Typography variant="caption" color="text.secondary">
              {mvpCopy.bypassLandingPromiseCheckHint}
            </Typography>
          </Stack>
        </MvpActionPage>
      </Stack>
    );
  }

  return (
    <Stack spacing={3} id="launchos-mvp-prd-form">
      <MvpActionPage
        title="Set release goals"
        description="Name the release and write activation, retention, and explicit non-goals. Feature table approval is the next page — one decision at a time."
        callToAction="Fill the fields below, then continue to approve features."
      >
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Pathway {draft.pathwayId} · {draft.creditBudget} credits ≈ {draft.buildTimeBoxDays}{' '}
            builder days
          </Typography>
          <TextField
            label="Release name"
            fullWidth
            disabled={!canEdit}
            value={draft.releaseName}
            onChange={(e) => onChange?.({ ...draft, releaseName: e.target.value })}
          />
          <TextField
            label="Activation goals (one per line)"
            multiline
            minRows={3}
            fullWidth
            disabled={!canEdit}
            value={draft.activationGoals.join('\n')}
            onChange={(e) =>
              onChange?.({
                ...draft,
                activationGoals: e.target.value
                  .split('\n')
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
          />
          <TextField
            label="Retention goals (one per line)"
            multiline
            minRows={2}
            fullWidth
            disabled={!canEdit}
            value={draft.retentionGoals.join('\n')}
            onChange={(e) =>
              onChange?.({
                ...draft,
                retentionGoals: e.target.value
                  .split('\n')
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
          />
          <TextField
            label="Explicit non-goals (one per line)"
            multiline
            minRows={3}
            fullWidth
            disabled={!canEdit}
            value={draft.explicitNonGoals.join('\n')}
            onChange={(e) =>
              onChange?.({
                ...draft,
                explicitNonGoals: e.target.value
                  .split('\n')
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
          />
          <TextField
            label="NFR — accuracy"
            fullWidth
            disabled={!canEdit}
            value={draft.nfr.accuracyNotes || ''}
            onChange={(e) =>
              onChange?.({ ...draft, nfr: { ...draft.nfr, accuracyNotes: e.target.value } })
            }
          />
          <TextField
            label="NFR — security"
            fullWidth
            disabled={!canEdit}
            value={draft.nfr.securityNotes || ''}
            onChange={(e) =>
              onChange?.({ ...draft, nfr: { ...draft.nfr, securityNotes: e.target.value } })
            }
          />
        </Stack>
      </MvpActionPage>
    </Stack>
  );
}

export function prdPrimaryLabel(draft: PrdDraft, locked: boolean): string {
  if (locked) return 'View outcome';
  if (normalizePrdStep(draft.processStep) === 'release_goals') {
    return 'Continue to approve features';
  }
  return 'Lock Final PRD';
}

export function advancePrdStep(draft: PrdDraft): PrdDraft | 'lock' {
  if (normalizePrdStep(draft.processStep) === 'release_goals') {
    return { ...draft, processStep: 'approve_features' };
  }
  return 'lock';
}

export function prdBackStep(draft: PrdDraft): PrdDraft | 'explainer' {
  if (normalizePrdStep(draft.processStep) === 'approve_features') {
    return { ...draft, processStep: 'release_goals' };
  }
  return 'explainer';
}
