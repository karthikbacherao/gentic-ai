'use client';

import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { marketResearchCopy, marketResearchIds } from '@/cms/market-research';
import { KeyValueList } from '@/components/dashboard/diagnosis/KeyValueList';
import { LabeledRadioGroup } from '@/components/dashboard/form/LabeledRadioGroup';
import { LabeledTextField } from '@/components/dashboard/form/LabeledTextField';
import { PRIMARY_MARKET_REGION_LABELS } from '@/lib/market/primary-market-region';
import type { ResearchScopeDraft } from '@/lib/market-research/artifacts/scope-schema';

type Props = {
  value: ResearchScopeDraft;
  locked: boolean;
  onChange: (next: ResearchScopeDraft) => void;
};

export function ScopeSection({ value, locked, onChange }: Props) {
  const ids = marketResearchIds.section('scope');
  const regionLabel = value.primaryMarketRegion
    ? PRIMARY_MARKET_REGION_LABELS[value.primaryMarketRegion]
    : '—';

  const overviewItems = [
    {
      id: ids.field('archetype'),
      label: 'Venture archetype',
      value: value.ventureArchetype || '—',
    },
    {
      id: ids.field('region'),
      label: 'Primary market region',
      value: regionLabel,
    },
    {
      id: ids.field('geo-pack'),
      label: marketResearchCopy.geoPackLabel,
      value: value.geoSourcePackId || '—',
    },
    {
      id: ids.field('acv'),
      label: 'Target ACV (USD)',
      value:
        value.targetAcvFloorUsd != null
          ? `$${value.targetAcvFloorUsd.toLocaleString('en-US')}`
          : '—',
    },
    {
      id: ids.field('runway'),
      label: 'Runway (months)',
      value: value.runwayMonths != null ? String(value.runwayMonths) : '—',
    },
    {
      id: ids.field('budget'),
      label: 'Validation budget (USD midpoint)',
      value:
        value.validationBudgetUsd != null
          ? `$${value.validationBudgetUsd.toLocaleString('en-US')}`
          : '—',
    },
    {
      id: ids.field('buyer'),
      label: 'Buyer persona',
      value: value.buyerPersona?.title || '—',
    },
  ];

  const hypothesisOptions = (value.hypothesisOptions || []).map((h) => ({
    value: h.id,
    label: `${h.title}${h.estimatedAcvUsd ? ` · $${h.estimatedAcvUsd.toLocaleString('en-US')} ACV` : ''}`,
  }));

  return (
    <Stack id={ids.form} spacing={2.5}>
      <Typography variant="h5" fontWeight={700}>
        Research Scope Brief
      </Typography>
      <Typography variant="body2" color="text.secondary">
        {marketResearchCopy.scopeConfirmHelp}
      </Typography>

      <KeyValueList id={ids.field('overview')} title="Inherited constraints" items={overviewItems} />

      {!hypothesisOptions.length ? (
        <Alert severity="warning">
          No Phase 2 hypotheses found. Complete Ideation hypotheses before locking Market Research
          scope.
        </Alert>
      ) : null}

      {!locked && hypothesisOptions.length ? (
        <LabeledRadioGroup
          id={ids.field('primary-hypothesis')}
          labelId={ids.fieldLabel('primary-hypothesis')}
          name="primaryHypothesisId"
          label={marketResearchCopy.primaryHypothesisLabel}
          value={value.primaryHypothesisId || ''}
          options={hypothesisOptions}
          onChange={(next) => {
            const selected = (value.hypothesisOptions || []).find((h) => h.id === next);
            onChange({
              ...value,
              primaryHypothesisId: next,
              siblingHypothesisIds: (value.hypothesisOptions || [])
                .filter((h) => h.id !== next)
                .map((h) => h.id),
              targetAcvFloorUsd: selected?.estimatedAcvUsd || value.targetAcvFloorUsd,
              buyerPersona: {
                ...value.buyerPersona,
                title: selected?.targetIcp || value.buyerPersona?.title || 'Decision maker',
              },
            });
          }}
          required
        />
      ) : null}

      {!locked ? (
        <LabeledTextField
          id={ids.field('edit-acv')}
          name="targetAcvFloorUsd"
          label="Target ACV floor (USD)"
          type="number"
          value={value.targetAcvFloorUsd != null ? String(value.targetAcvFloorUsd) : ''}
          onChange={(next) =>
            onChange({
              ...value,
              targetAcvFloorUsd: next ? Number.parseInt(next, 10) : undefined,
            })
          }
          presentation="question"
          required
        />
      ) : null}

      <Stack spacing={1}>
        <Typography variant="subtitle2" fontWeight={700}>
          {marketResearchCopy.queuedQueriesLabel}
        </Typography>
        {(value.queuedQueries || []).map((query) => (
          <Typography key={query.id} variant="body2" color="text.secondary">
            [{query.track}/{query.module}] {query.queryText}
          </Typography>
        ))}
      </Stack>

      {locked ? (
        <Alert severity="success" id={ids.field('locked-banner')}>
          Research scope is locked. Secondary research can use this brief.
        </Alert>
      ) : null}
    </Stack>
  );
}
