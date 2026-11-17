'use client';

import Alert from '@mui/material/Alert';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import { mvpBudgetCopy, mvpPathwayCms } from '@/cms/mvp-scoping';
import { boundaryPathwayQuestions } from '@/cms/mvp-scoping-questionnaires';
import { effectiveCreditBudget } from '@/lib/mvp/budget/credits';
import type { Stage711BoundaryDraft } from '@/lib/mvp/artifacts/schemas';

type Props = {
  draft: Stage711BoundaryDraft;
  locked?: boolean;
  onChange: (draft: Stage711BoundaryDraft) => void;
};

export function BoundarySection({ draft, locked, onChange }: Props) {
  const questions = boundaryPathwayQuestions[draft.pathwayId];
  const pathwayMeta = mvpPathwayCms[draft.pathwayId];

  const setField = (id: string, value: string) => {
    if (id === 'wedgeStatement' || id === 'verticalSliceStatement' || id === 'validatedLearningGoal') {
      onChange({ ...draft, [id]: value });
    }
  };

  const setRisk = (
    key: keyof Stage711BoundaryDraft['fourRisks'],
    patch: Partial<Stage711BoundaryDraft['fourRisks']['value']>,
  ) => {
    onChange({
      ...draft,
      fourRisks: {
        ...draft.fourRisks,
        [key]: { ...draft.fourRisks[key], ...patch },
      },
    });
  };

  return (
    <Stack spacing={3} id="launchos-mvp-boundary-form">
      {draft.crHighPassWarn ? (
        <Alert severity="warning">
          No CR_High pass arm in Phase 6 — you can still scope, but treat Soft Launch as higher risk.
        </Alert>
      ) : null}

      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
        <Typography variant="body2" color="text.secondary">
          Selected pathway
        </Typography>
        <Chip size="small" color="primary" variant="outlined" label={pathwayMeta.label} />
      </Stack>

      <Stack spacing={1.5}>
        <Typography variant="h6" fontWeight={700}>
          {questions.title}
        </Typography>
        <Typography color="text.secondary">{questions.intro}</Typography>
        {questions.fields.map((field) => (
          <TextField
            key={field.id}
            label={field.label}
            helperText={field.helper}
            multiline={field.multiline}
            minRows={field.minRows}
            fullWidth
            disabled={locked}
            value={
              field.id === 'wedgeStatement'
                ? draft.wedgeStatement
                : field.id === 'verticalSliceStatement'
                  ? draft.verticalSliceStatement
                  : field.id === 'validatedLearningGoal'
                    ? draft.validatedLearningGoal
                    : ''
            }
            onChange={(e) => setField(field.id, e.target.value)}
          />
        ))}
      </Stack>

      <Stack spacing={1}>
        <Typography variant="h6" fontWeight={700}>
          Cagan 4 risks
        </Typography>
        {(
          [
            ['value', 'Value'],
            ['usability', 'Usability'],
            ['feasibility', 'Feasibility'],
            ['viability', 'Viability'],
          ] as const
        ).map(([key, label]) => (
          <Stack key={key} spacing={1}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={draft.fourRisks[key].ok}
                  disabled={locked}
                  onChange={(e) => setRisk(key, { ok: e.target.checked })}
                />
              }
              label={`${label} reviewed`}
            />
            <TextField
              size="small"
              label={`${label} notes`}
              fullWidth
              disabled={locked}
              value={draft.fourRisks[key].notes}
              onChange={(e) => setRisk(key, { notes: e.target.value })}
            />
          </Stack>
        ))}
      </Stack>

      <Stack spacing={1.5}>
        <Typography variant="h6" fontWeight={700}>
          Budget
        </Typography>
        <Typography color="text.secondary">{mvpBudgetCopy.creditsExplainer}</Typography>
        <TextField
          type="number"
          label="Build cap (days)"
          helperText={`Credits auto-scale: ${effectiveCreditBudget(draft.buildCapDays)} / 100 max`}
          disabled={locked}
          value={draft.buildCapDays}
          inputProps={{ min: 1, max: 45 }}
          onChange={(e) => {
            const buildCapDays = Math.min(45, Math.max(1, Number(e.target.value) || 1));
            onChange({
              ...draft,
              buildCapDays,
              creditBudget: effectiveCreditBudget(buildCapDays),
              processStep: 'confirm_budget',
            });
          }}
        />
        {draft.landingPromiseClaims.length ? (
          <Alert severity="info">
            {draft.landingPromiseClaims.length} landing-page promise claim(s) will seed Must-Haves.
          </Alert>
        ) : null}
        {draft.personaGuardrailsApplied.length ? (
          <Alert severity="info">
            Persona guardrails: {draft.personaGuardrailsApplied.join(' · ')}
          </Alert>
        ) : null}
      </Stack>
    </Stack>
  );
}
