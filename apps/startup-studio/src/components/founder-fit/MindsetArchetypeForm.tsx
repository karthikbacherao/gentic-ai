'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {
  founderFitIds,
  mindsetAnchorOptions,
  mindsetFormCopy,
} from '@/cms/founder-fit';
import { LabeledRadioGroup } from '@/components/dashboard/form/LabeledRadioGroup';
import { LabeledTextField } from '@/components/dashboard/form/LabeledTextField';
import type { Stage2MindsetDraft } from '@/lib/founder-fit/artifacts/stage2-schema';
import type { GeneratedProbe } from '@/lib/founder-fit/probes/rule-engine';

type Props = {
  value: Stage2MindsetDraft;
  probes: GeneratedProbe[];
  error?: string | null;
  onChange: (next: Stage2MindsetDraft) => void;
};

export function MindsetArchetypeForm({ value, probes, error, onChange }: Props) {
  const ids = founderFitIds.section('mindset');
  const prompts = mindsetFormCopy.prompts;
  const titles = mindsetFormCopy.anchorTitles;

  function setAnchor<K extends keyof Stage2MindsetDraft['anchors']>(
    key: K,
    next: NonNullable<Stage2MindsetDraft['anchors'][K]>,
  ) {
    onChange({
      ...value,
      anchors: { ...value.anchors, [key]: next },
      selectedProbeIds: probes.map((p) => p.id),
    });
  }

  function setProbeAnswer(probeId: string, answer: string) {
    const others = (value.probeAnswers || []).filter((row) => row.probeId !== probeId);
    onChange({
      ...value,
      selectedProbeIds: probes.map((p) => p.id),
      probeAnswers: [...others, { probeId, answer }],
    });
  }

  function answerFor(probeId: string) {
    return value.probeAnswers?.find((row) => row.probeId === probeId)?.answer || '';
  }

  return (
    <Box id={ids.form} component="form" noValidate>
      {error ? (
        <Alert id={ids.error} severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : null}

      <Typography variant="h6" fontWeight={800} gutterBottom>
        {mindsetFormCopy.anchorsTitle}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {mindsetFormCopy.anchorsHelp}
      </Typography>

      <Stack spacing={3} sx={{ mb: 4 }}>
        <Box>
          <Typography variant="overline" color="text.secondary">
            {titles.spark}
          </Typography>
          <LabeledRadioGroup
            id={ids.field('spark')}
            labelId={ids.fieldLabel('spark')}
            name="spark"
            label={prompts.spark}
            help={mindsetFormCopy.promptHelp.spark}
            value={value.anchors.spark || ''}
            options={mindsetAnchorOptions.spark}
            onChange={(next) =>
              setAnchor('spark', next as NonNullable<Stage2MindsetDraft['anchors']['spark']>)
            }
            required
          />
        </Box>
        <Box>
          <Typography variant="overline" color="text.secondary">
            {titles.pivotPersist}
          </Typography>
          <LabeledRadioGroup
            id={ids.field('pivot-persist')}
            labelId={ids.fieldLabel('pivot-persist')}
            name="pivotPersist"
            label={prompts.pivotPersist}
            help={mindsetFormCopy.promptHelp.pivotPersist}
            value={value.anchors.pivotPersist || ''}
            options={mindsetAnchorOptions.pivotPersist}
            onChange={(next) =>
              setAnchor(
                'pivotPersist',
                next as NonNullable<Stage2MindsetDraft['anchors']['pivotPersist']>,
              )
            }
            required
          />
        </Box>
        <Box>
          <Typography variant="overline" color="text.secondary">
            {titles.speedPerfection}
          </Typography>
          <LabeledRadioGroup
            id={ids.field('speed-perfection')}
            labelId={ids.fieldLabel('speed-perfection')}
            name="speedPerfection"
            label={prompts.speedPerfection}
            help={mindsetFormCopy.promptHelp.speedPerfection}
            value={value.anchors.speedPerfection || ''}
            options={mindsetAnchorOptions.speedPerfection}
            onChange={(next) =>
              setAnchor(
                'speedPerfection',
                next as NonNullable<Stage2MindsetDraft['anchors']['speedPerfection']>,
              )
            }
            required
          />
        </Box>
        <Box>
          <Typography variant="overline" color="text.secondary">
            {titles.allocation50k}
          </Typography>
          <LabeledRadioGroup
            id={ids.field('allocation-50k')}
            labelId={ids.fieldLabel('allocation-50k')}
            name="allocation50k"
            label={prompts.allocation50k}
            help={mindsetFormCopy.promptHelp.allocation50k}
            value={value.anchors.allocation50k || ''}
            options={mindsetAnchorOptions.allocation50k}
            onChange={(next) =>
              setAnchor(
                'allocation50k',
                next as NonNullable<Stage2MindsetDraft['anchors']['allocation50k']>,
              )
            }
            required
          />
        </Box>
        <Box>
          <Typography variant="overline" color="text.secondary">
            {titles.defensibilityLocus}
          </Typography>
          <LabeledRadioGroup
            id={ids.field('defensibility')}
            labelId={ids.fieldLabel('defensibility')}
            name="defensibilityLocus"
            label={prompts.defensibilityLocus}
            help={mindsetFormCopy.promptHelp.defensibilityLocus}
            value={value.anchors.defensibilityLocus || ''}
            options={mindsetAnchorOptions.defensibilityLocus}
            onChange={(next) =>
              setAnchor(
                'defensibilityLocus',
                next as NonNullable<Stage2MindsetDraft['anchors']['defensibilityLocus']>,
              )
            }
            required
          />
        </Box>
      </Stack>

      <Typography variant="h6" fontWeight={800} gutterBottom>
        {mindsetFormCopy.probesTitle}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {mindsetFormCopy.probesHelp}
      </Typography>

      <Stack spacing={3}>
        {probes.map((probe) => (
          <LabeledTextField
            key={probe.id}
            id={ids.field(`probe-${probe.id}`)}
            name={`probe-${probe.id}`}
            label={probe.prompt}
            helperText={probe.theme}
            presentation="question"
            value={answerFor(probe.id)}
            onChange={(next) => setProbeAnswer(probe.id, next)}
            required
            multiline
            minRows={3}
          />
        ))}
      </Stack>
    </Box>
  );
}
