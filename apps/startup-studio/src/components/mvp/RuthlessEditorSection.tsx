'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { mvpCopy } from '@/cms/mvp-scoping';
import type { Stage713ScopeReductionDraft } from '@/lib/mvp/artifacts/schemas';
import { BudgetMeterChip } from './BudgetMeterChip';
import { FeatureCandidateTable } from './FeatureCandidateTable';
import { MvpActionPage } from './MvpActionPage';

type Props = {
  draft: Stage713ScopeReductionDraft;
  locked?: boolean;
  outcomeView?: boolean;
  onChange?: (draft: Stage713ScopeReductionDraft) => void;
};

function hasWozModes(features: Stage713ScopeReductionDraft['features']): boolean {
  return features.some((f) => f.deliveryMode === 'concierge' || f.deliveryMode === 'hybrid');
}

export function RuthlessEditorSection({ draft, locked, outcomeView, onChange }: Props) {
  const readOnly = Boolean(locked || outcomeView || !onChange);
  const [wozEnabled, setWozEnabled] = React.useState(() => hasWozModes(draft.features));

  React.useEffect(() => {
    if (hasWozModes(draft.features)) setWozEnabled(true);
  }, [draft.features]);

  const deferred = draft.features.filter(
    (f) =>
      f.pri === 'P2' ||
      f.moscow === 'could' ||
      f.moscow === 'wont' ||
      f.scopeSignal === 'cut',
  );

  const showDeliveryMode = wozEnabled;

  return (
    <Stack spacing={3} id="launchos-mvp-ruthless_editor-form">
      <MvpActionPage
        title={outcomeView ? 'Refined scope' : 'Assign Pri / Sev and fit the budget'}
        description={
          outcomeView
            ? 'Priority, severity, and day estimates locked for Final PRD.'
            : 'This is where you decide what ships in v1.0. Set Priority (P0 Must / P1 Nice / P2 Backlog) and Severity, tune days, and keep Must-Have software inside the credit/day meter.'
        }
        callToAction={
          outcomeView
            ? undefined
            : 'Edit the feature table until the meter is green, then lock Refine.'
        }
      >
        <BudgetMeterChip
          mustDays={draft.mustHaveSoftwareDays}
          capDays={draft.effectiveCapDays}
          mustCredits={draft.mustHaveSoftwareCredits}
          creditBudget={draft.effectiveCreditBudget}
          withinCap={draft.withinCap}
        />
        {!draft.withinCap ? (
          <Alert severity="error" sx={{ mt: 1.5 }}>
            Must-Have software exceeds budget. Demote to Nice / Backlog
            {wozEnabled ? ', or mark rows Concierge / hybrid' : ' — or enable Wizard-of-Oz below'}{' '}
            before lock.
          </Alert>
        ) : (
          <Alert severity="success" sx={{ mt: 1.5 }}>
            Within credit/day budget.
          </Alert>
        )}
        {draft.mustHaveConciergeDays > 0 ? (
          <Alert severity="info" sx={{ mt: 1.5 }}>
            Concierge / hybrid ops load: {draft.mustHaveConciergeDays} days (excluded from eng
            budget).
          </Alert>
        ) : null}

        {!outcomeView ? (
          <Stack spacing={0.5} sx={{ mt: 2 }}>
            <FormControlLabel
              control={
                <Switch
                  checked={wozEnabled}
                  disabled={readOnly}
                  onChange={(_, checked) => setWozEnabled(checked)}
                  inputProps={{ 'aria-label': mvpCopy.enableWoz }}
                />
              }
              label={mvpCopy.enableWoz}
            />
            <Typography variant="body2" color="text.secondary">
              {mvpCopy.enableWozHint}
            </Typography>
          </Stack>
        ) : showDeliveryMode ? (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
            Wizard-of-Oz / Concierge modes were used on one or more features.
          </Typography>
        ) : null}
      </MvpActionPage>

      <FeatureCandidateTable
        title="Feature priorities & effort"
        features={draft.features}
        locked={locked}
        readOnly={readOnly}
        defaultEditing={!readOnly}
        priorityMode="must_nice"
        showDeliveryMode={showDeliveryMode}
        onChange={
          onChange && !readOnly
            ? (features) => onChange({ ...draft, features, processStep: 'moscow' })
            : undefined
        }
      />

      {deferred.length ? (
        <Stack spacing={1}>
          <Typography variant="h6" fontWeight={700}>
            Cut rationale (Backlog / demotions)
          </Typography>
          {deferred.map((f) =>
            readOnly ? (
              <Typography key={f.featId} variant="body2">
                <strong>{f.featId}</strong> —{' '}
                {draft.cutRationaleByFeatId[f.featId]?.trim() || 'No rationale yet'}
              </Typography>
            ) : (
              <TextField
                key={f.featId}
                label={`Why backlog / defer ${f.featId}?`}
                fullWidth
                disabled={locked}
                value={draft.cutRationaleByFeatId[f.featId] || ''}
                onChange={(e) =>
                  onChange?.({
                    ...draft,
                    processStep: 'approve_cuts',
                    cutRationaleByFeatId: {
                      ...draft.cutRationaleByFeatId,
                      [f.featId]: e.target.value,
                    },
                  })
                }
              />
            ),
          )}
        </Stack>
      ) : null}
    </Stack>
  );
}
