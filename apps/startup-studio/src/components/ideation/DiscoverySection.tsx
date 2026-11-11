'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import { Callout } from '@/components/dashboard/diagnosis/Callout';
import { KeyValueList } from '@/components/dashboard/diagnosis/KeyValueList';
import { LabeledTextField } from '@/components/dashboard/form/LabeledTextField';
import { ideationCopy, ideationIds } from '@/cms/ideation';
import {
  countFreeformIdeas,
  defaultResearchConfig,
  type BacklogDraft,
  type ProblemIdea,
} from '@/lib/ideation/artifacts/backlog-schema';
import { FREEFORM_IDEA_CAP } from '@/lib/ideation/artifacts/keys';

type Props = {
  value: BacklogDraft;
  locked: boolean;
  researching: boolean;
  researchStatus: string | null;
  onChange: (next: BacklogDraft) => void;
  onRunResearch: () => void;
  onAddFreeform: (idea: { title: string; painSummary: string }) => void;
};

export function DiscoverySection({
  value,
  locked,
  researching,
  researchStatus,
  onChange,
  onRunResearch,
  onAddFreeform,
}: Props) {
  const ids = ideationIds.section('discovery');
  const researchConfig = value.researchConfig || defaultResearchConfig();
  const freeformCount = countFreeformIdeas(value.ideas || []);
  const [freeTitle, setFreeTitle] = React.useState('');
  const [freePain, setFreePain] = React.useState('');

  function patchProbe(probeId: string, answer: string) {
    onChange({
      ...value,
      probes: (value.probes || []).map((probe) =>
        probe.id === probeId ? { ...probe, answer } : probe,
      ),
    });
  }

  function patchFieldTasks(patch: Partial<BacklogDraft['fieldTasks']>) {
    onChange({
      ...value,
      fieldTasks: { ...(value.fieldTasks || {}), ...patch },
    });
  }

  function patchResearch(patch: Partial<typeof researchConfig>) {
    onChange({
      ...value,
      researchConfig: { ...researchConfig, ...patch },
    });
  }

  return (
    <Stack id={ids.form} spacing={3}>
      <Box>
        <Typography variant="h5" fontWeight={700} gutterBottom>
          Guided discovery
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Answer kickstart probes, log field work, optionally run research, and build a raw problem
          backlog.
        </Typography>
      </Box>

      <Stack spacing={2}>
        <Typography variant="subtitle1" fontWeight={700}>
          Kickstart probes
        </Typography>
        {(value.probes || []).map((probe) => (
          <LabeledTextField
            key={probe.id}
            id={ids.field(probe.id)}
            name={probe.id}
            label={probe.prompt}
            value={probe.answer || ''}
            onChange={(next) => patchProbe(probe.id, next)}
            presentation="question"
            multiline
            minRows={2}
          />
        ))}
      </Stack>

      <Stack spacing={2}>
        <Typography variant="subtitle1" fontWeight={700}>
          Field task notes
        </Typography>
        <LabeledTextField
          id={ids.field('spreadsheet-audit')}
          name="spreadsheetAuditNotes"
          label="Spreadsheet / workflow audit notes"
          value={value.fieldTasks?.spreadsheetAuditNotes || ''}
          onChange={(next) => patchFieldTasks({ spreadsheetAuditNotes: next })}
          presentation="question"
          multiline
          minRows={3}
        />
        <LabeledTextField
          id={ids.field('peer-pain')}
          name="peerPainLog"
          label="Peer pain log"
          value={value.fieldTasks?.peerPainLog || ''}
          onChange={(next) => patchFieldTasks({ peerPainLog: next })}
          presentation="question"
          multiline
          minRows={3}
        />
      </Stack>

      <Stack spacing={1.5}>
        <Typography variant="subtitle1" fontWeight={700}>
          Research suite
        </Typography>
        <FormControlLabel
          control={
            <Switch
              id={ids.field('collaborative-planning')}
              checked={Boolean(researchConfig.collaborativePlanning)}
              onChange={(_, checked) => patchResearch({ collaborativePlanning: checked })}
              disabled={locked || researching}
            />
          }
          label={ideationCopy.discoveryPlanningSwitch}
        />
        <Typography variant="caption" color="text.secondary">
          Depth: {researchConfig.depth} (standard by default)
        </Typography>
        <Button
          id={ids.field('run-research')}
          variant="outlined"
          disabled={locked || researching}
          onClick={onRunResearch}
        >
          {researching ? 'Research running…' : ideationCopy.discoveryRunResearch}
        </Button>
        <Callout
          id={ids.field('research-hint')}
          tone="info"
          title="Async research"
          body={ideationCopy.researchMayTakeMinutes}
        />
        {researchStatus ? (
          <Alert severity={researchStatus === 'succeeded' ? 'success' : 'info'}>
            Research status: {researchStatus}
          </Alert>
        ) : null}
      </Stack>

      <Stack spacing={1.5}>
        <Typography variant="subtitle1" fontWeight={700}>
          Freeform ideas
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {ideationCopy.freeformCapHint} ({freeformCount}/{FREEFORM_IDEA_CAP})
        </Typography>
        {!locked ? (
          <Stack spacing={1.5}>
            <LabeledTextField
              id={ids.field('freeform-title')}
              name="freeformTitle"
              label="Idea title"
              value={freeTitle}
              onChange={setFreeTitle}
              presentation="question"
            />
            <LabeledTextField
              id={ids.field('freeform-pain')}
              name="freeformPain"
              label="Pain summary"
              value={freePain}
              onChange={setFreePain}
              presentation="question"
              multiline
              minRows={2}
            />
            <Button
              id={ids.field('add-freeform')}
              variant="outlined"
              disabled={freeformCount >= FREEFORM_IDEA_CAP || !freeTitle.trim() || !freePain.trim()}
              onClick={() => {
                onAddFreeform({ title: freeTitle.trim(), painSummary: freePain.trim() });
                setFreeTitle('');
                setFreePain('');
              }}
            >
              {ideationCopy.discoveryAddIdea}
            </Button>
          </Stack>
        ) : null}
      </Stack>

      <BacklogList ideas={value.ideas || []} />
    </Stack>
  );
}

function BacklogList({ ideas }: { ideas: ProblemIdea[] }) {
  const ids = ideationIds.section('discovery');
  if (!ideas.length) {
    return (
      <Typography variant="body2" color="text.secondary">
        No backlog ideas yet. Add freeform ideas, log field notes into ideas, or run research.
      </Typography>
    );
  }

  return (
    <KeyValueList
      id={ids.field('backlog')}
      title={`Raw problem backlog (${ideas.length})`}
      items={ideas.map((idea) => ({
        id: ids.field(`idea-${idea.id}`),
        label: idea.title,
        value: `${idea.painSummary} · ${idea.sources.join(', ')}`,
      }))}
    />
  );
}
