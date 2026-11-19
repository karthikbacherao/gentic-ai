'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import CircularProgress from '@mui/material/CircularProgress';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {
  founderFitIds,
  profileFormCopy,
  profileFormPages,
  profileOptions,
  type ProfileFormPageId,
} from '@/cms/founder-fit';
import { LabeledCheckboxGroup } from '@/components/dashboard/form/LabeledCheckboxGroup';
import { LabeledRadioGroup } from '@/components/dashboard/form/LabeledRadioGroup';
import { LabeledTextField } from '@/components/dashboard/form/LabeledTextField';
import type { Stage1ProfileDraft } from '@/lib/founder-fit/artifacts/stage1-schema';
import { emptyResumeExtract, type ResumeExtract } from '@/lib/founder-fit/parse/extract-schema';
import { applyResumeExtractToDraft } from '@/lib/founder-fit/parse/apply-extract';
import { ResumeDropzone } from './ResumeDropzone';

type Props = {
  page: ProfileFormPageId;
  value: Stage1ProfileDraft;
  error?: string | null;
  onChange: (next: Stage1ProfileDraft) => void;
};

type ParseUiStatus = 'idle' | 'parsing' | 'ready' | 'failed';

function pageMeta(page: ProfileFormPageId) {
  return profileFormPages.find((entry) => entry.id === page) ?? profileFormPages[0];
}

export function ProfileAmbitionForm({ page, value, error, onChange }: Props) {
  const ids = founderFitIds.section('profile');
  const valueRef = React.useRef(value);
  const [parseStatus, setParseStatus] = React.useState<ParseUiStatus>('idle');
  const [parseError, setParseError] = React.useState<string | null>(null);
  const prompts = profileFormCopy.prompts;
  const promptHelp = profileFormCopy.promptHelp;
  const meta = pageMeta(page);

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
    setParseError(null);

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
      if (data?.parseStatus === 'ready') {
        setParseStatus('ready');
        setParseError(null);
      } else {
        setParseStatus('failed');
        setParseError(data?.error?.trim() || null);
      }
    } catch {
      setParseStatus('failed');
      setParseError('Network error while parsing the document.');
    }
  }

  return (
    <Box id={ids.form} component="form" noValidate>
      {error ? (
        <Alert id={ids.error} severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : null}

      <Typography variant="overline" color="text.secondary">
        {meta.label}
      </Typography>
      <Typography variant="h6" fontWeight={800} gutterBottom sx={{ mt: 0.5 }}>
        {meta.title}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        {meta.blurb}
      </Typography>

      {page === 'ingestion' ? (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {profileFormCopy.ingestionHelp}
          </Typography>

          <ResumeDropzone filename={value.resumeFilename} onUploaded={handleUploaded} />

          {parseStatus === 'parsing' ? (
            <Alert
              id={ids.field('parse-status')}
              severity="info"
              icon={<CircularProgress size={18} color="inherit" aria-hidden />}
              sx={{ mt: 2 }}
              role="status"
              aria-live="polite"
              aria-busy="true"
            >
              <Stack spacing={0.5}>
                <Typography variant="body2" fontWeight={600}>
                  {profileFormCopy.parsePending}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {profileFormCopy.parsePendingHint}
                </Typography>
              </Stack>
            </Alert>
          ) : null}
          {parseStatus === 'ready' ? (
            <Alert id={ids.field('parse-status')} severity="success" sx={{ mt: 2 }}>
              {profileFormCopy.parseReady}
            </Alert>
          ) : null}
          {parseStatus === 'failed' ? (
            <Alert id={ids.field('parse-status')} severity="warning" sx={{ mt: 2 }}>
              {profileFormCopy.parseFailed}
              {parseError ? (
                <Typography variant="body2" sx={{ mt: 1 }} color="text.secondary">
                  {parseError}
                </Typography>
              ) : null}
            </Alert>
          ) : null}
        </>
      ) : null}

      {page === 'mirror' ? (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            {profileFormCopy.mirrorHelp}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2, fontStyle: 'italic' }}>
            {profileFormCopy.mirrorAgentLeadIn}
          </Typography>
          <Stack spacing={2.5} sx={{ mb: 2 }}>
            {profileOptions.mirrorFields.map((field) => (
              <LabeledTextField
                key={field.id}
                id={ids.field(field.id)}
                name={field.id}
                label={field.label}
                presentation="question"
                multiline
                minRows={2}
                value={
                  (value.mirror as Record<string, string | boolean | undefined>)[
                    field.id
                  ]?.toString() || ''
                }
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
            sx={{ alignItems: 'flex-start' }}
          />
        </>
      ) : null}

      {page === 'baselines' ? (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {profileFormCopy.baselinesHelp}
          </Typography>
          <Stack spacing={3}>
            <LabeledRadioGroup
              id={ids.field('superpower')}
              labelId={ids.fieldLabel('superpower')}
              name="functionalSuperpower"
              label={prompts.superpower}
              help={promptHelp.superpower}
              value={value.baselines.functionalSuperpower || ''}
              options={profileOptions.superpowers}
              onChange={(next) =>
                patch({
                  baselines: {
                    ...value.baselines,
                    functionalSuperpower:
                      next as Stage1ProfileDraft['baselines']['functionalSuperpower'],
                  },
                })
              }
              required
            />
            <LabeledRadioGroup
              id={ids.field('warm-network')}
              labelId={ids.fieldLabel('warm-network')}
              name="warmNetworkBand"
              label={prompts.warmNetwork}
              help={promptHelp.warmNetwork}
              value={value.baselines.warmNetworkBand || ''}
              options={profileOptions.warmNetwork}
              onChange={(next) =>
                patch({
                  baselines: {
                    ...value.baselines,
                    warmNetworkBand: next as Stage1ProfileDraft['baselines']['warmNetworkBand'],
                  },
                })
              }
              required
            />
            <LabeledTextField
              id={ids.field('runway-months')}
              name="runwayMonths"
              label={prompts.runwayMonths}
              help={promptHelp.runwayMonths}
              type="number"
              presentation="question"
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
              label={prompts.commitment}
              help={promptHelp.commitment}
              value={value.baselines.commitmentLevel || ''}
              options={profileOptions.commitment}
              onChange={(next) =>
                patch({
                  baselines: {
                    ...value.baselines,
                    commitmentLevel: next as Stage1ProfileDraft['baselines']['commitmentLevel'],
                  },
                })
              }
              required
            />
            <LabeledRadioGroup
              id={ids.field('validation-budget')}
              labelId={ids.fieldLabel('validation-budget')}
              name="validationBudget"
              label={prompts.validationBudget}
              help={promptHelp.validationBudget}
              value={value.baselines.validationBudget || ''}
              options={profileOptions.validationBudget}
              onChange={(next) =>
                patch({
                  baselines: {
                    ...value.baselines,
                    validationBudget: next as Stage1ProfileDraft['baselines']['validationBudget'],
                  },
                })
              }
              required
            />
            <LabeledRadioGroup
              id={ids.field('primary-market-region')}
              labelId={ids.fieldLabel('primary-market-region')}
              name="primaryMarketRegion"
              label={prompts.primaryMarketRegion}
              help={promptHelp.primaryMarketRegion}
              value={value.baselines.primaryMarketRegion || ''}
              options={profileOptions.primaryMarketRegion}
              onChange={(next) =>
                patch({
                  baselines: {
                    ...value.baselines,
                    primaryMarketRegion:
                      next as Stage1ProfileDraft['baselines']['primaryMarketRegion'],
                  },
                })
              }
              required
            />
            <LabeledTextField
              id={ids.field('execution-history')}
              name="executionHistory"
              label={prompts.executionHistory}
              help={promptHelp.executionHistory}
              value={value.baselines.executionHistory || ''}
              onChange={(next) =>
                patch({ baselines: { ...value.baselines, executionHistory: next } })
              }
              presentation="question"
              multiline
              minRows={3}
              required
            />
          </Stack>
        </>
      ) : null}

      {page === 'scope' ? (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {profileFormCopy.governanceHelp}
          </Typography>
          <Stack spacing={3} sx={{ mb: 3 }}>
            <LabeledRadioGroup
              id={ids.field('venture-archetype')}
              labelId={ids.fieldLabel('venture-archetype')}
              name="ventureArchetype"
              label={prompts.ventureArchetype}
              help={promptHelp.ventureArchetype}
              value={value.governance.ventureArchetype || ''}
              options={profileOptions.ventureArchetype}
              onChange={(next) =>
                patch({
                  governance: {
                    ...value.governance,
                    ventureArchetype: next as Stage1ProfileDraft['governance']['ventureArchetype'],
                  },
                })
              }
              required
            />
            <LabeledRadioGroup
              id={ids.field('rich-vs-king')}
              labelId={ids.fieldLabel('rich-vs-king')}
              name="richVsKing"
              label={prompts.richVsKing}
              help={promptHelp.richVsKing}
              value={value.governance.richVsKing || ''}
              options={profileOptions.richVsKing}
              onChange={(next) =>
                patch({
                  governance: {
                    ...value.governance,
                    richVsKing: next as Stage1ProfileDraft['governance']['richVsKing'],
                  },
                })
              }
              required
            />
            <LabeledRadioGroup
              id={ids.field('dilution')}
              labelId={ids.fieldLabel('dilution')}
              name="dilutionOpenness"
              label={prompts.dilution}
              help={promptHelp.dilution}
              value={value.governance.dilutionOpenness || ''}
              options={profileOptions.dilution}
              onChange={(next) =>
                patch({
                  governance: {
                    ...value.governance,
                    dilutionOpenness: next as Stage1ProfileDraft['governance']['dilutionOpenness'],
                  },
                })
              }
              required
            />
          </Stack>

          <Typography variant="h6" fontWeight={700} gutterBottom>
            {profileFormCopy.agentTitle}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {profileFormCopy.agentHelp}
          </Typography>
          <Stack spacing={3}>
            <LabeledCheckboxGroup
              id={ids.field('agent-superpowers')}
              labelId={ids.fieldLabel('agent-superpowers')}
              label={prompts.agentSuperpowers}
              help={promptHelp.agentSuperpowers}
              values={value.agentMode.selectedSuperpowers || []}
              options={profileOptions.agentSuperpowers}
              onChange={(next) =>
                patch({
                  agentMode: {
                    ...value.agentMode,
                    selectedSuperpowers:
                      next as Stage1ProfileDraft['agentMode']['selectedSuperpowers'],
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
              label={prompts.pushback}
              help={promptHelp.pushback}
              value={value.agentMode.pushbackIntensity || ''}
              options={profileOptions.pushback}
              onChange={(next) =>
                patch({
                  agentMode: {
                    ...value.agentMode,
                    pushbackIntensity:
                      next as Stage1ProfileDraft['agentMode']['pushbackIntensity'],
                  },
                })
              }
              required
            />
          </Stack>
        </>
      ) : null}
    </Box>
  );
}
