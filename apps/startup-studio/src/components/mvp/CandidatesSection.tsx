'use client';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { mvpCopy } from '@/cms/mvp-scoping';
import { candidatesPathwayIntros } from '@/cms/mvp-scoping-questionnaires';
import {
  approvedJourneys,
  shortlistedFeatures,
  type FeatureCandidate,
  type Stage712CandidatesDraft,
  type UserJourney,
} from '@/lib/mvp/artifacts/schemas';
import {
  createBlankJourney,
  missingMustHaveFeatIds,
  validateJourneysBeforeShortlist,
} from '@/lib/mvp/journeys/coverage';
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

function mustHaveList(features: FeatureCandidate[]): FeatureCandidate[] {
  return features.filter((f) => f.moscow === 'must' && f.targetRelease === 'v1.0');
}

export function CandidatesSection({ draft, locked, outcomeView, onChange }: Props) {
  const step = normalizeStep(draft.processStep);
  const canEdit = Boolean(onChange) && !locked && !outcomeView;
  const missingIds = missingMustHaveFeatIds(draft.features, draft.journeys);
  const mustList = mustHaveList(draft.features);

  const updateJourney = (idx: number, patch: Partial<UserJourney>) => {
    if (!onChange) return;
    const journeys = draft.journeys.map((j, i) => (i === idx ? { ...j, ...patch } : j));
    onChange({ ...draft, journeys });
  };

  const toggleJourneyFeat = (idx: number, featId: string) => {
    if (!onChange) return;
    const uj = draft.journeys[idx];
    const set = new Set(uj.featIds || []);
    if (set.has(featId)) set.delete(featId);
    else set.add(featId);
    updateJourney(idx, { featIds: Array.from(set) });
  };

  const addJourney = () => {
    if (!onChange || draft.journeys.length >= MAX_JOURNEYS) return;
    onChange({
      ...draft,
      journeys: [
        ...draft.journeys,
        createBlankJourney(draft.journeys, {
          personaHint: draft.journeys[0]?.persona || '',
          featIds: missingIds.slice(0, 3),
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
        description="Write happy-path journeys (recommend 2, max 4). Steps are user actions — tag the features each journey spans with chips below. Cover every Must-Have before shortlisting."
        callToAction="Edit or add journeys, tag feature chips, Approve the ones for the Final PRD, then continue."
      >
        <Stack spacing={2}>
          {missingIds.length ? (
            <Alert severity="warning">
              Missing Must-Have coverage:{' '}
              {missingIds.map((id) => (
                <Chip
                  key={id}
                  size="small"
                  color="warning"
                  label={id}
                  sx={{ mr: 0.5, mb: 0.5 }}
                />
              ))}
              Tag these on a journey&apos;s feature chips, or add another journey.
            </Alert>
          ) : (
            <Alert severity="success">
              All Must-Have features are tagged on at least one journey.
            </Alert>
          )}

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
                        label: '',
                      },
                    ];
                    updateJourney(idx, { steps });
                  }}
                >
                  {mvpCopy.addJourneyStep}
                </Button>
              ) : null}

              <Stack spacing={0.75} pt={0.5}>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  Features this journey spans
                </Typography>
                <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                  {(mustList.length ? mustList : draft.features).map((f) => {
                    const selected = (uj.featIds || []).includes(f.featId);
                    const isMissingMust =
                      f.moscow === 'must' &&
                      f.targetRelease === 'v1.0' &&
                      missingIds.includes(f.featId);
                    return (
                      <Chip
                        key={f.featId}
                        size="small"
                        label={f.featId}
                        color={selected ? 'primary' : isMissingMust ? 'warning' : 'default'}
                        variant={selected ? 'filled' : 'outlined'}
                        onClick={
                          canEdit ? () => toggleJourneyFeat(idx, f.featId) : undefined
                        }
                        title={f.name}
                      />
                    );
                  })}
                  {!draft.features.length ? (
                    <Typography variant="caption" color="text.secondary">
                      Prefill features first to tag journeys.
                    </Typography>
                  ) : null}
                </Stack>
              </Stack>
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
          Skim IDs for journey chips. Shortlisting is next — no Pri/Sev here. Every Must-Have
          should be tagged on a journey before you continue.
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

export type AdvanceCandidatesResult =
  | Stage712CandidatesDraft
  | 'lock'
  | { blocked: string };

export function advanceCandidatesStep(
  draft: Stage712CandidatesDraft,
): AdvanceCandidatesResult {
  if (normalizeStep(draft.processStep) === 'draft_journeys') {
    const blocked = validateJourneysBeforeShortlist(draft.features, draft.journeys);
    if (blocked) return { blocked };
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
