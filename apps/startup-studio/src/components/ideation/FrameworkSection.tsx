'use client';

import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Callout } from '@/components/dashboard/diagnosis/Callout';
import { LabeledRadioGroup } from '@/components/dashboard/form/LabeledRadioGroup';
import { QuestionHelpIcon } from '@/components/dashboard/form/QuestionHelpIcon';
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
  const selectedMeta = value.selectedFramework
    ? ideationFrameworkLibrary[value.selectedFramework]
    : null;

  return (
    <Stack id={ids.form} spacing={2.5}>
      <Typography variant="h5" fontWeight={700}>
        Framework pathway
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Review the agent recommendation, then select one ideation pathway to activate for discovery.
        Match the pathway to your problem space, industry, and how buyers already spend time or money.
      </Typography>

      <Stack spacing={1.25}>
        <Typography variant="subtitle2" fontWeight={700}>
          Pathway guidance
        </Typography>
        {Object.values(ideationFrameworkLibrary).map((fw) => (
          <Stack
            key={fw.id}
            direction="row"
            spacing={1}
            alignItems="flex-start"
            sx={{ py: 0.5 }}
          >
            <Typography variant="body2" sx={{ flex: 1 }}>
              <strong>{fw.title}</strong> — {fw.thesis}
            </Typography>
            <QuestionHelpIcon
              help={`Choose when: ${fw.chooseWhen} Avoid when: ${fw.avoidWhen} Mental model: ${fw.mentalModel}. Benchmark: ${fw.benchmark}`}
              label={`Guidance for ${fw.title}`}
            />
          </Stack>
        ))}
      </Stack>

      {recommendedMeta ? (
        <Callout
          id={ids.field('recommendation')}
          tone="info"
          title={`Recommended: ${recommendedMeta.title}`}
          body={`${value.rationale || recommendedMeta.thesis} ${recommendedMeta.chooseWhen}`}
        />
      ) : null}

      <LabeledRadioGroup
        id={ids.field('select')}
        labelId={ids.fieldLabel('select')}
        name="selectedFramework"
        label="Select ideation framework"
        help="Pick one pathway. Discovery questions and research agents specialize to this thesis — override the agent if your lived edge better matches another pathway."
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

      {selectedMeta ? (
        <Callout
          id={ids.field('selected-detail')}
          tone="success"
          title={selectedMeta.title}
          body={`Mental model: ${selectedMeta.mentalModel}. Benchmark: ${selectedMeta.benchmark}. Choose when: ${selectedMeta.chooseWhen}`}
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
