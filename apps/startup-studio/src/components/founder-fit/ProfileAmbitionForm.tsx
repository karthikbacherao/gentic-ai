'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { founderFitIds, profileFormCopy, profileOptions } from '@/cms/founder-fit';
import { LabeledCheckboxGroup } from '@/components/dashboard/form/LabeledCheckboxGroup';
import { LabeledRadioGroup } from '@/components/dashboard/form/LabeledRadioGroup';
import { LabeledTextField } from '@/components/dashboard/form/LabeledTextField';
import type { Stage1ProfileDraft } from '@/lib/founder-fit/artifacts/stage1-schema';
import { emptyResumeExtract, type ResumeExtract } from '@/lib/founder-fit/parse/extract-schema';
import { applyResumeExtractToDraft } from '@/lib/founder-fit/parse/resume';
import { ResumeDropzone } from './ResumeDropzone';

type Props = {
  value: Stage1ProfileDraft;
  error?: string | null;
  onChange: (next: Stage1ProfileDraft) => void;
};

type ParseUiStatus = 'idle' | 'parsing' | 'ready' | 'failed';

export function ProfileAmbitionForm({ value, error, onChange }: Props) {
  const ids = founderFitIds.section('profile');
  const valueRef = React.useRef(value);
  const [parseStatus, setParseStatus] = React.useState<ParseUiStatus>('idle');

  React.useEffect(() => {
    valueRef.current = value;
  }, [value]);

  function patch(partial: Partial<Stage1ProfileDraft>) {
    onChange({ ...valueRef.current, ...partial });
  }

  async function handleUploaded(result: { uploadId: string; filename: string }) {
    const withUpload = {
      ...valueRef.current,
      uploadId: result.uploadId,
      resumeFilename: result.filename,
    };
    valueRef.current = withUpload;
    onChange(withUpload);
    setParseStatus('parsing');

    try {
      const response = await fetch('/api/founder-fit/parse-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ uploadId: result.uploadId }),
      });
      const data = (await response.json().catch(() => null)) as {
        parseStatus?: 'ready' | 'failed';
        extract?: ResumeExtract;
        error?: string | null;
      } | null;

      const extract = data?.extract || emptyResumeExtract();
      const next = applyResumeExtractToDraft(valueRef.current, extract);
      valueRef.current = next;
      onChange(next);
      setParseStatus(data?.parseStatus === 'ready' ? 'ready' : 'failed');
    } catch {
      setParseStatus('failed');
    }
  }

  return (
    <Box id={ids.form} component="form" noValidate>
      {error ? (
        <Alert id={ids.error} severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : null}

      <Typography variant="h6" fontWeight={700} gutterBottom>
        {profileFormCopy.ingestionTitle}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {profileFormCopy.ingestionHelp}
      </Typography>

      <ResumeDropzone
        filename={value.resumeFilename}
        onUploaded={handleUploaded}
      />

      {parseStatus === 'parsing' ? (
        <Alert id={ids.field('parse-status')} severity="info" sx={{ mb: 2 }}>
          {profileFormCopy.parsePending}
        </Alert>
      ) : null}
      {parseStatus === 'ready' ? (
        <Alert id={ids.field('parse-status')} severity="success" sx={{ mb: 2 }}>
          {profileFormCopy.parseReady}
        </Alert>
      ) : null}
      {parseStatus === 'failed' ? (
        <Alert id={ids.field('parse-status')} severity="warning" sx={{ mb: 2 }}>
          {profileFormCopy.parseFailed}
        </Alert>
      ) : null}

      <Stack spacing={2} sx={{ mb: 3 }}>
        {profileOptions.linkFields.map((field) => (
          <LabeledTextField
            key={field.id}
            id={ids.field(field.id)}
            name={field.id}
            label={field.label}
            value={(value.links as Record<string, string | undefined>)[field.id] || ''}
            onChange={(next) =>
              patch({
                links: {
                  ...value.links,
                  [field.id]: next,
                },
              })
            }
          />
        ))}
      </Stack>

      <Typography variant="h6" fontWeight={700} gutterBottom>
        {profileFormCopy.mirrorTitle}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {profileFormCopy.mirrorHelp}
      </Typography>
      <Stack spacing={2} sx={{ mb: 2 }}>
        {profileOptions.mirrorFields.map((field) => (
          <LabeledTextField
            key={field.id}
            id={ids.field(field.id)}
            name={field.id}
            label={field.label}
            value={(value.mirror as Record<string, string | boolean | undefined>)[field.id]?.toString() || ''}
            onChange={(next) =>
              patch({
                mirror: {
                  ...value.mirror,
                  [field.id]: next,
                  verifiedByFounder: false,
                },
              })
            }
          />
        ))}
      </Stack>
      <FormControlLabel
        control={
          <Checkbox
            id={ids.field('mirror-verified')}
            checked={Boolean(value.mirror.verifiedByFounder)}
            onChange={(event) =>
              patch({
                mirror: { ...value.mirror, verifiedByFounder: event.target.checked },
              })
            }
          />
        }
        label={profileFormCopy.confirmMirrorLabel}
        sx={{ mb: 3 }}
      />

      <Typography variant="h6" fontWeight={700} gutterBottom>
        {profileFormCopy.baselinesTitle}
      </Typography>
      <Stack spacing={2} sx={{ mb: 3 }}>
        <LabeledRadioGroup
          id={ids.field('superpower')}
          labelId={ids.fieldLabel('superpower')}
          name="functionalSuperpower"
          label="Functional superpower"
          value={value.baselines.functionalSuperpower || ''}
          options={profileOptions.superpowers}
          onChange={(next) =>
            patch({ baselines: { ...value.baselines, functionalSuperpower: next as Stage1ProfileDraft['baselines']['functionalSuperpower'] } })
          }
          required
        />
        <LabeledRadioGroup
          id={ids.field('warm-network')}
          labelId={ids.fieldLabel('warm-network')}
          name="warmNetworkBand"
          label="Warm distribution wedge"
          value={value.baselines.warmNetworkBand || ''}
          options={profileOptions.warmNetwork}
          onChange={(next) =>
            patch({ baselines: { ...value.baselines, warmNetworkBand: next as Stage1ProfileDraft['baselines']['warmNetworkBand'] } })
          }
          required
        />
        <LabeledTextField
          id={ids.field('runway-months')}
          name="runwayMonths"
          label="Personal runway (months)"
          type="number"
          value={value.baselines.runwayMonths?.toString() ?? ''}
          onChange={(next) =>
            patch({
              baselines: {
                ...value.baselines,
                runwayMonths: next === '' ? undefined : Number(next),
              },
            })
          }
          required
        />
        <LabeledRadioGroup
          id={ids.field('commitment')}
          labelId={ids.fieldLabel('commitment')}
          name="commitmentLevel"
          label="Commitment level"
          value={value.baselines.commitmentLevel || ''}
          options={profileOptions.commitment}
          onChange={(next) =>
            patch({ baselines: { ...value.baselines, commitmentLevel: next as Stage1ProfileDraft['baselines']['commitmentLevel'] } })
          }
          required
        />
        <LabeledRadioGroup
          id={ids.field('validation-budget')}
          labelId={ids.fieldLabel('validation-budget')}
          name="validationBudget"
          label="Validation capital budget"
          value={value.baselines.validationBudget || ''}
          options={profileOptions.validationBudget}
          onChange={(next) =>
            patch({ baselines: { ...value.baselines, validationBudget: next as Stage1ProfileDraft['baselines']['validationBudget'] } })
          }
          required
        />
        <LabeledTextField
          id={ids.field('execution-history')}
          name="executionHistory"
          label="Past 24-month execution history"
          value={value.baselines.executionHistory || ''}
          onChange={(next) =>
            patch({ baselines: { ...value.baselines, executionHistory: next } })
          }
          required
        />
      </Stack>

      <Typography variant="h6" fontWeight={700} gutterBottom>
        {profileFormCopy.governanceTitle}
      </Typography>
      <Stack spacing={2} sx={{ mb: 3 }}>
        <LabeledRadioGroup
          id={ids.field('venture-archetype')}
          labelId={ids.fieldLabel('venture-archetype')}
          name="ventureArchetype"
          label="3–5 year financial milestone"
          value={value.governance.ventureArchetype || ''}
          options={profileOptions.ventureArchetype}
          onChange={(next) =>
            patch({ governance: { ...value.governance, ventureArchetype: next as Stage1ProfileDraft['governance']['ventureArchetype'] } })
          }
          required
        />
        <LabeledRadioGroup
          id={ids.field('rich-vs-king')}
          labelId={ids.fieldLabel('rich-vs-king')}
          name="richVsKing"
          label="Rich vs King preference"
          value={value.governance.richVsKing || ''}
          options={profileOptions.richVsKing}
          onChange={(next) =>
            patch({ governance: { ...value.governance, richVsKing: next as Stage1ProfileDraft['governance']['richVsKing'] } })
          }
          required
        />
        <LabeledRadioGroup
          id={ids.field('dilution')}
          labelId={ids.fieldLabel('dilution')}
          name="dilutionOpenness"
          label="Governance & dilution openness"
          value={value.governance.dilutionOpenness || ''}
          options={profileOptions.dilution}
          onChange={(next) =>
            patch({ governance: { ...value.governance, dilutionOpenness: next as Stage1ProfileDraft['governance']['dilutionOpenness'] } })
          }
          required
        />
      </Stack>

      <Typography variant="h6" fontWeight={700} gutterBottom>
        {profileFormCopy.agentTitle}
      </Typography>
      <Stack spacing={2}>
        <LabeledCheckboxGroup
          id={ids.field('agent-superpowers')}
          labelId={ids.fieldLabel('agent-superpowers')}
          label="Agent superpowers"
          values={value.agentMode.selectedSuperpowers || []}
          options={profileOptions.agentSuperpowers}
          onChange={(next) =>
            patch({
              agentMode: {
                ...value.agentMode,
                selectedSuperpowers: next as Stage1ProfileDraft['agentMode']['selectedSuperpowers'],
              },
            })
          }
          max={2}
          required
        />
        <LabeledRadioGroup
          id={ids.field('pushback')}
          labelId={ids.fieldLabel('pushback')}
          name="pushbackIntensity"
          label="Pushback intensity"
          value={value.agentMode.pushbackIntensity || ''}
          options={profileOptions.pushback}
          onChange={(next) =>
            patch({
              agentMode: {
                ...value.agentMode,
                pushbackIntensity: next as Stage1ProfileDraft['agentMode']['pushbackIntensity'],
              },
            })
          }
          required
        />
      </Stack>
    </Box>
  );
}
