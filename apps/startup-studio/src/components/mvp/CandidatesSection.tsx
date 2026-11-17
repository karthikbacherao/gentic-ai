'use client';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { candidatesPathwayIntros } from '@/cms/mvp-scoping-questionnaires';
import {
  approvedJourneys,
  shortlistedFeatures,
  type Stage712CandidatesDraft,
  type UserJourney,
} from '@/lib/mvp/artifacts/schemas';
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
  step: Stage712CandidatesDraft['processStep'],
): 'draft_journeys' | 'shortlist_features' {
  if (step === 'shortlist_features') return 'shortlist_features';
  return 'draft_journeys';
}

export function CandidatesSection({ draft, locked, outcomeView, onChange }: Props) {
  const step = normalizeStep(draft.processStep);
  const canEdit = Boolean(onChange) && !locked && !outcomeView;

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
        description="This step is about the first version of happy-path journeys (recommend 2, max 4). Features stay in the background as a guide — you’ll shortlist them on the next page."
        callToAction="Edit each journey, then Approve the ones that belong in the Final PRD."
      >
        <Stack spacing={2}>
          {!draft.journeys.length ? (
            <Typography variant="body2" color="text.secondary">
              No journeys yet — Prefill with AI to draft the first versions.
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
                <Typography fontWeight={700}>
                  {uj.ujId} · {uj.persona || 'Persona TBD'}
                </Typography>
                {canEdit ? (
                  <Button
                    size="small"
                    variant={uj.approved ? 'outlined' : 'contained'}
                    color={uj.approved ? 'success' : 'primary'}
                    onClick={() => {
                      const journeys = draft.journeys.map((j, i) =>
                        i === idx ? { ...j, approved: !j.approved } : j,
                      );
                      onChange?.({ ...draft, journeys });
                    }}
                  >
                    {uj.approved ? 'Approved' : 'Approve journey'}
                  </Button>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    {uj.approved ? 'Approved' : 'Not approved'}
                  </Typography>
                )}
              </Stack>
              <TextField
                label="Trigger"
                fullWidth
                disabled={!canEdit}
                value={uj.trigger}
                onChange={(e) => {
                  const journeys = draft.journeys.map((j, i) =>
                    i === idx ? { ...j, trigger: e.target.value } : j,
                  );
                  onChange?.({ ...draft, journeys });
                }}
              />
              <TextField
                label="Aha! outcome"
                fullWidth
                disabled={!canEdit}
                value={uj.ahaOutcome}
                onChange={(e) => {
                  const journeys = draft.journeys.map((j, i) =>
                    i === idx ? { ...j, ahaOutcome: e.target.value } : j,
                  );
                  onChange?.({ ...draft, journeys });
                }}
              />
              <Typography variant="body2" color="text.secondary">
                Steps:{' '}
                {uj.steps
                  .map((s) => `${s.label}${s.featId ? ` (${s.featId})` : ''}`)
                  .join(' → ')}
              </Typography>
            </Stack>
          ))}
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
          here.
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
