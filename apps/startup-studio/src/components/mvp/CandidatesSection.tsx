'use client';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { mvpCopy } from '@/cms/mvp-scoping';
import { candidatesPathwayIntros } from '@/cms/mvp-scoping-questionnaires';
import {
  approvedJourneys,
  shortlistedFeatures,
  type Stage712CandidatesDraft,
  type UserJourney,
} from '@/lib/mvp/artifacts/schemas';
import { createBlankJourney } from '@/lib/mvp/journeys/coverage';
import { FeatureGuideTable } from './FeatureGuideTable';
import { JourneyReadableList } from './JourneyReadableList';
import { MvpActionPage } from './MvpActionPage';

type Props = {
  draft: Stage712CandidatesDraft;
  locked?: boolean;
  outcomeView?: boolean;
  onChange?: (draft: Stage712CandidatesDraft) => void;
};

function normalizeStep(
  draft: Stage712CandidatesDraft['processStep'],
): 'draft_journeys' | 'shortlist_features' {
  if (draft === 'shortlist_features') return 'shortlist_features';
  return 'draft_journeys';
}

const MAX_JOURNEYS = 4;
const MAX_STEPS = 10;

export function CandidatesSection({ draft, locked, outcomeView, onChange }: Props) {
  const step = normalizeStep(draft.processStep);
  const canEdit = Boolean(onChange) && !locked && !outcomeView;

  const updateJourney = (idx: number, patch: Partial<UserJourney>) => {
    if (!onChange) return;
    const journeys = draft.journeys.map((j, i) => (i === idx ? { ...j, ...patch } : j));
    onChange({ ...draft, journeys });
  };

  const addJourney = () => {
    if (!onChange || draft.journeys.length >= MAX_JOURNEYS) return;
    onChange({
      ...draft,
      journeys: [
        ...draft.journeys,
        createBlankJourney(draft.journeys, {
          personaHint: '',
          featId: draft.features[0]?.featId,
        }),
      ],
    });
  };

  const removeJourney = (idx: number) => {
    if (!onChange) return;
    onChange({
      ...draft,
      journeys: draft.journeys.filter((_, i) => i !== idx),
    });
  };

  if (outcomeView || locked) {
    const journeys = approvedJourneys(draft.journeys);
    const features = shortlistedFeatures(draft.features);
    return (
      <Stack spacing={3} id="launchos-mvp-candidates-form">
        <Typography color="text.secondary">
          {features.length} shortlisted features · {journeys.length} approved journeys · pathway{' '}
          {draft.pathwayId}
        </Typography>
        <JourneyReadableList journeys={journeys.length ? journeys : draft.journeys} />
        <FeatureGuideTable features={features.length ? features : draft.features} locked />
      </Stack>
    );
  }

  if (step === 'shortlist_features') {
    return (
      <Stack spacing={3} id="launchos-mvp-candidates-form">
        <MvpActionPage
          title="Shortlist features"
          description="Use this guide list to decide what belongs in the first MVP cut. Pri, Sev, and day estimates come next in Refine — keep this list minimal."
          callToAction="Shortlist or drop each row, then lock this section."
        >
          <FeatureGuideTable
            features={draft.features}
            locked={locked}
            onChange={
              canEdit ? (features) => onChange?.({ ...draft, features }) : undefined
            }
          />
        </MvpActionPage>
      </Stack>
    );
  }

  return (
    <Stack spacing={3} id="launchos-mvp-candidates-form">
      <Alert severity="info">{candidatesPathwayIntros[draft.pathwayId]}</Alert>

      <MvpActionPage
        title="Draft user journeys"
        description="This step is about the first version of happy-path journeys (recommend 2, max 4). Every Must-Have feature should appear on at least one approved journey step. Features stay in the background as a guide — you’ll shortlist them on the next page."
        callToAction="Edit or add journeys, Approve the ones that belong in the Final PRD, then continue."
      >
        <Stack spacing={2}>
          {!draft.journeys.length ? (
            <Typography variant="body2" color="text.secondary">
              {mvpCopy.emptyJourneysHint}
            </Typography>
          ) : null}

          {draft.journeys.map((uj, idx) => (
            <Stack
              key={uj.ujId}
              spacing={1.25}
              sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 2 }}
            >
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1}
                justifyContent="space-between"
                alignItems={{ sm: 'center' }}
              >
                <Typography fontWeight={700}>{uj.ujId}</Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  {canEdit ? (
                    <>
                      <Button
                        size="small"
                        variant={uj.approved ? 'outlined' : 'contained'}
                        color={uj.approved ? 'success' : 'primary'}
                        onClick={() => updateJourney(idx, { approved: !uj.approved })}
                      >
                        {uj.approved ? 'Approved' : 'Approve journey'}
                      </Button>
                      <Button
                        size="small"
                        color="inherit"
                        onClick={() => removeJourney(idx)}
                      >
                        {mvpCopy.removeJourney}
                      </Button>
                    </>
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      {uj.approved ? 'Approved' : 'Not approved'}
                    </Typography>
                  )}
                </Stack>
              </Stack>

              <TextField
                label="Persona"
                fullWidth
                disabled={!canEdit}
                value={uj.persona}
                onChange={(e) => updateJourney(idx, { persona: e.target.value })}
              />
              <TextField
                label="Trigger"
                fullWidth
                disabled={!canEdit}
                value={uj.trigger}
                onChange={(e) => updateJourney(idx, { trigger: e.target.value })}
              />
              <TextField
                label="Aha! outcome"
                fullWidth
                disabled={!canEdit}
                value={uj.ahaOutcome}
                onChange={(e) => updateJourney(idx, { ahaOutcome: e.target.value })}
              />

              <Typography variant="subtitle2" fontWeight={700}>
                Steps
              </Typography>
              {uj.steps.map((s, stepIdx) => (
                <Stack
                  key={s.stepId}
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={1}
                  alignItems={{ sm: 'center' }}
                >
                  <TextField
                    label={`Step ${stepIdx + 1}`}
                    fullWidth
                    disabled={!canEdit}
                    value={s.label}
                    onChange={(e) => {
                      const steps = uj.steps.map((row, i) =>
                        i === stepIdx ? { ...row, label: e.target.value } : row,
                      );
                      updateJourney(idx, { steps });
                    }}
                  />
                  <TextField
                    select
                    label="Feature"
                    sx={{ minWidth: 140 }}
                    disabled={!canEdit}
                    value={s.featId || ''}
                    onChange={(e) => {
                      const steps = uj.steps.map((row, i) =>
                        i === stepIdx
                          ? { ...row, featId: e.target.value || undefined }
                          : row,
                      );
                      updateJourney(idx, { steps });
                    }}
                  >
                    <MenuItem value="">— none —</MenuItem>
                    {draft.features.map((f) => (
                      <MenuItem key={f.featId} value={f.featId}>
                        {f.featId}
                      </MenuItem>
                    ))}
                  </TextField>
                  {canEdit && uj.steps.length > 1 ? (
                    <Button
                      size="small"
                      color="inherit"
                      onClick={() => {
                        const steps = uj.steps.filter((_, i) => i !== stepIdx);
                        updateJourney(idx, { steps });
                      }}
                    >
                      Remove
                    </Button>
                  ) : null}
                </Stack>
              ))}
              {canEdit && uj.steps.length < MAX_STEPS ? (
                <Button
                  size="small"
                  variant="text"
                  sx={{ alignSelf: 'flex-start' }}
                  onClick={() => {
                    const steps = [
                      ...uj.steps,
                      {
                        stepId: `${uj.ujId}-S${uj.steps.length + 1}`,
                        label: `Step ${uj.steps.length + 1}`,
                        featId: draft.features[0]?.featId,
                      },
                    ];
                    updateJourney(idx, { steps });
                  }}
                >
                  {mvpCopy.addJourneyStep}
                </Button>
              ) : null}
            </Stack>
          ))}

          {canEdit ? (
            <Button
              variant="outlined"
              onClick={addJourney}
              disabled={draft.journeys.length >= MAX_JOURNEYS}
              sx={{ alignSelf: 'flex-start' }}
            >
              {mvpCopy.addJourney}
            </Button>
          ) : null}
        </Stack>
      </MvpActionPage>

      <Stack
        spacing={1}
        sx={{
          border: '1px dashed',
          borderColor: 'divider',
          borderRadius: 1,
          p: 2,
          bgcolor: 'action.hover',
        }}
      >
        <Typography variant="subtitle2" fontWeight={700} color="text.secondary">
          Feature guide (background)
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Skim IDs referenced in journey steps. Shortlisting happens on the next page — no Pri/Sev
          here. Every Must-Have should appear on an approved journey before lock.
        </Typography>
        <FeatureGuideTable features={draft.features} locked />
      </Stack>
    </Stack>
  );
}

export function candidatesPrimaryLabel(
  draft: Stage712CandidatesDraft,
  locked: boolean,
): string {
  if (locked) return 'View outcome';
  if (normalizeStep(draft.processStep) === 'draft_journeys') return 'Continue to shortlist';
  return 'Lock section';
}

export function advanceCandidatesStep(
  draft: Stage712CandidatesDraft,
): Stage712CandidatesDraft | 'lock' {
  if (normalizeStep(draft.processStep) === 'draft_journeys') {
    return { ...draft, processStep: 'shortlist_features' };
  }
  return 'lock';
}

export function candidatesBackStep(
  draft: Stage712CandidatesDraft,
): Stage712CandidatesDraft | 'explainer' {
  if (normalizeStep(draft.processStep) === 'shortlist_features') {
    return { ...draft, processStep: 'draft_journeys' };
  }
  return 'explainer';
}

export type { UserJourney };
