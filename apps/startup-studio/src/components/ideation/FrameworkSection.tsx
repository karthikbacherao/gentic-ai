'use client';

import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Callout } from '@/components/dashboard/diagnosis/Callout';
import { LabeledRadioGroup } from '@/components/dashboard/form/LabeledRadioGroup';
import { ideationFrameworkLibrary, ideationIds } from '@/cms/ideation';
import type { FrameworkDraft, IdeationFrameworkId } from '@/lib/ideation/artifacts/framework-schema';

type Props = {
  value: FrameworkDraft;
  locked: boolean;
  onChange: (next: FrameworkDraft) => void;
};

const FRAMEWORK_OPTIONS = Object.values(ideationFrameworkLibrary).map((fw) => ({
  value: fw.id,
  label: `${fw.title} — ${fw.thesis}`,
}));

export function FrameworkSection({ value, locked, onChange }: Props) {
  const ids = ideationIds.section('framework');
  const recommendedId = value.agentRecommendedFramework;
  const recommendedMeta = recommendedId
    ? ideationFrameworkLibrary[recommendedId as IdeationFrameworkId]
    : null;

  return (
    <Stack id={ids.form} spacing={2.5}>
      <Typography variant="h5" fontWeight={700}>
        Framework pathway
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Review the agent recommendation, then select one ideation pathway to activate for discovery.
      </Typography>

      {recommendedMeta ? (
        <Callout
          id={ids.field('recommendation')}
          tone="info"
          title={`Recommended: ${recommendedMeta.title}`}
          body={value.rationale || recommendedMeta.thesis}
        />
      ) : null}

      <LabeledRadioGroup
        id={ids.field('select')}
        labelId={ids.fieldLabel('select')}
        name="selectedFramework"
        label="Select ideation framework"
        value={value.selectedFramework || ''}
        options={FRAMEWORK_OPTIONS}
        onChange={(next) =>
          onChange({
            ...value,
            selectedFramework: next as IdeationFrameworkId,
          })
        }
        required
        error={!value.selectedFramework && !locked ? 'Select a framework to continue' : undefined}
      />

      {value.selectedFramework ? (
        <Callout
          id={ids.field('selected-detail')}
          tone="success"
          title={ideationFrameworkLibrary[value.selectedFramework].title}
          body={`Mental model: ${ideationFrameworkLibrary[value.selectedFramework].mentalModel}. Benchmark: ${ideationFrameworkLibrary[value.selectedFramework].benchmark}`}
        />
      ) : null}

      {locked ? (
        <Typography variant="body2" color="success.main" fontWeight={600}>
          Framework pathway is locked.
        </Typography>
      ) : null}
    </Stack>
  );
}
