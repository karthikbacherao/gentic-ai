'use client';

import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { KeyValueList } from '@/components/dashboard/diagnosis/KeyValueList';
import { LabeledTextField } from '@/components/dashboard/form/LabeledTextField';
import { ideationIds } from '@/cms/ideation';
import type { BoundaryDraft } from '@/lib/ideation/artifacts/boundary-schema';
import { PRIMARY_MARKET_REGION_LABELS } from '@/lib/market/primary-market-region';

type Props = {
  value: BoundaryDraft;
  locked: boolean;
  onChange: (next: BoundaryDraft) => void;
};

function joinList(values: string[] | undefined): string {
  return (values || []).join(', ');
}

function splitList(value: string): string[] {
  return value
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

export function BoundarySection({ value, locked, onChange }: Props) {
  const ids = ideationIds.section('boundary');
  const grid = value.opportunityGridSpec || {};

  function patchGrid(patch: Partial<BoundaryDraft['opportunityGridSpec']>) {
    onChange({
      ...value,
      opportunityGridSpec: { ...grid, ...patch },
    });
  }

  const overviewItems = [
    {
      id: ids.field('vertical'),
      label: 'Target vertical',
      value: grid.targetVertical || '—',
    },
    {
      id: ids.field('buyer'),
      label: 'Buyer class',
      value: grid.targetBuyerClass || '—',
    },
    {
      id: ids.field('market-region'),
      label: 'Primary market region',
      value: grid.primaryMarketRegion
        ? PRIMARY_MARKET_REGION_LABELS[grid.primaryMarketRegion]
        : '—',
    },
    {
      id: ids.field('acv'),
      label: 'ACV floor (USD)',
      value: grid.acvFloorUsd != null ? `$${grid.acvFloorUsd.toLocaleString()}` : '—',
    },
    {
      id: ids.field('models'),
      label: 'Allowed models',
      value: joinList(grid.allowedModels) || '—',
    },
    {
      id: ids.field('mvp'),
      label: 'Max MVP build days',
      value: grid.maxMvpBuildDays != null ? String(grid.maxMvpBuildDays) : '—',
    },
    {
      id: ids.field('disqualified'),
      label: 'Disqualified categories',
      value: joinList(grid.disqualifiedCategories) || '—',
    },
  ];

  return (
    <Stack id={ids.form} spacing={2.5}>
      <Typography variant="h5" fontWeight={700}>
        Opportunity Search Grid
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Confirm the Phase 1 inheritance. Edit gaps if needed, then lock the search boundary.
      </Typography>

      <KeyValueList id={ids.field('overview')} title="Inherited boundary" items={overviewItems} />

      {!locked ? (
        <Stack spacing={2}>
          <LabeledTextField
            id={ids.field('edit-vertical')}
            name="targetVertical"
            label="Target vertical"
            value={grid.targetVertical || ''}
            onChange={(next) => patchGrid({ targetVertical: next })}
            presentation="question"
            required
          />
          <LabeledTextField
            id={ids.field('edit-buyer')}
            name="targetBuyerClass"
            label="Target buyer class"
            value={grid.targetBuyerClass || ''}
            onChange={(next) => patchGrid({ targetBuyerClass: next })}
            presentation="question"
            required
          />
          <LabeledTextField
            id={ids.field('edit-acv')}
            name="acvFloorUsd"
            label="ACV floor (USD)"
            type="number"
            value={grid.acvFloorUsd != null ? String(grid.acvFloorUsd) : ''}
            onChange={(next) =>
              patchGrid({ acvFloorUsd: next ? Number.parseInt(next, 10) : undefined })
            }
            presentation="question"
            required
          />
          <LabeledTextField
            id={ids.field('edit-models')}
            name="allowedModels"
            label="Allowed models (comma-separated)"
            value={joinList(grid.allowedModels)}
            onChange={(next) => patchGrid({ allowedModels: splitList(next) })}
            presentation="question"
            required
          />
          <LabeledTextField
            id={ids.field('edit-wedge')}
            name="technicalStackWedge"
            label="Technical stack wedge (comma-separated)"
            value={joinList(grid.technicalStackWedge)}
            onChange={(next) => patchGrid({ technicalStackWedge: splitList(next) })}
            presentation="question"
          />
          <LabeledTextField
            id={ids.field('edit-mvp')}
            name="maxMvpBuildDays"
            label="Max MVP build days"
            type="number"
            value={grid.maxMvpBuildDays != null ? String(grid.maxMvpBuildDays) : ''}
            onChange={(next) =>
              patchGrid({ maxMvpBuildDays: next ? Number.parseInt(next, 10) : undefined })
            }
            presentation="question"
            required
          />
          <LabeledTextField
            id={ids.field('edit-disqualified')}
            name="disqualifiedCategories"
            label="Disqualified categories (comma-separated)"
            value={joinList(grid.disqualifiedCategories)}
            onChange={(next) => patchGrid({ disqualifiedCategories: splitList(next) })}
            presentation="question"
            multiline
            minRows={2}
          />
          <LabeledTextField
            id={ids.field('edit-value')}
            name="primaryValueVector"
            label="Primary value vector"
            value={grid.primaryValueVector || ''}
            onChange={(next) => patchGrid({ primaryValueVector: next })}
            presentation="question"
          />
        </Stack>
      ) : (
        <Typography variant="body2" color="success.main" fontWeight={600}>
          Search boundary is locked.
        </Typography>
      )}
    </Stack>
  );
}
