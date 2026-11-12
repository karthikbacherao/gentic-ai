'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { Callout } from '@/components/dashboard/diagnosis/Callout';
import { LabeledSelectField } from '@/components/dashboard/form/LabeledSelectField';
import { LabeledTextField } from '@/components/dashboard/form/LabeledTextField';
import {
  discoveryStageMeta,
  ideationCopy,
  ideationFrameworkLibrary,
  ideationIds,
} from '@/cms/ideation';
import { composeProbeAnswer } from '@/lib/ideation/discovery/framework-questionnaire';
import {
  countFreeformIdeas,
  defaultResearchConfig,
  DISCOVERY_STAGES,
  type BacklogDraft,
  type DiscoveryProbe,
  type DiscoveryStage,
  type DiscoveryTask,
  type ProblemIdea,
} from '@/lib/ideation/artifacts/backlog-schema';
import type { IdeationFrameworkId } from '@/lib/ideation/artifacts/framework-schema';
import { FREEFORM_IDEA_CAP } from '@/lib/ideation/artifacts/keys';
import { PROBLEM_SOURCE_LABELS } from '@/lib/ideation/source-labels';

type Props = {
  value: BacklogDraft;
  locked: boolean;
  researching: boolean;
  researchingTaskId?: string | null;
  researchStatus: string | null;
  refining?: boolean;
  finalizing?: boolean;
  selectedFramework?: IdeationFrameworkId | null;
  onChange: (next: BacklogDraft) => void;
  onRunResearchTask: (task: DiscoveryTask) => void;
  onRefine: () => void;
  onFinalize: () => void;
  onAddFreeform: (idea: { title: string; painSummary: string }) => void;
  onSelectStage?: (stage: DiscoveryStage) => void;
};

const FLAG_COLOR: Record<string, 'default' | 'warning' | 'error' | 'info' | 'success'> = {
  blocker: 'error',
  warning: 'warning',
  info: 'info',
};

const STATUS_COLOR: Record<
  DiscoveryTask['status'],
  'default' | 'warning' | 'success' | 'error' | 'info'
> = {
  todo: 'default',
  in_progress: 'info',
  done: 'success',
  skipped: 'warning',
  failed: 'error',
};

export function DiscoverySection({
  value,
  locked,
  researching,
  researchingTaskId,
  researchStatus,
  refining,
  finalizing,
  selectedFramework,
  onChange,
  onRunResearchTask,
  onRefine,
  onFinalize,
  onAddFreeform,
  onSelectStage,
}: Props) {
  const ids = ideationIds.section('discovery');
  const stage = value.discoveryStage || 'freeform';
  const freeformCount = countFreeformIdeas(value.ideas || []);
  const [freeTitle, setFreeTitle] = React.useState('');
  const [freePain, setFreePain] = React.useState('');
  const stageMeta = discoveryStageMeta[stage];
  const frameworkLabel = selectedFramework
    ? ideationFrameworkLibrary[selectedFramework].title
    : 'selected pathway';
  const tasks = value.tasks || [];

  function patchProbe(
    probeId: string,
    patch: Partial<Pick<DiscoveryProbe, 'selectedOption' | 'freeformNote'>>,
  ) {
    onChange({
      ...value,
      probes: (value.probes || []).map((probe) => {
        if (probe.id !== probeId) return probe;
        const next = { ...probe, ...patch };
        return { ...next, answer: composeProbeAnswer(next) };
      }),
    });
  }

  function patchTask(taskId: string, patch: Partial<DiscoveryTask>) {
    onChange({
      ...value,
      tasks: (value.tasks || []).map((task) =>
        task.id === taskId ? { ...task, ...patch } : task,
      ),
    });
  }

  const showTaskTable =
    stage === 'questionnaire' ||
    stage === 'refine' ||
    stage === 'research' ||
    stage === 'final';

  return (
    <Stack id={ids.form} spacing={3}>
      <Box>
        <Typography variant="h5" fontWeight={700} gutterBottom>
          Guided discovery
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Five stages: freeform seeds → {frameworkLabel} questionnaire → refine & flag → task table /
          research agents → final data-driven ideas.
        </Typography>
      </Box>

      <Box
        id={ids.field('stage-nav')}
        sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}
        component="nav"
        aria-label="Discovery stages"
      >
        {DISCOVERY_STAGES.map((id) => {
          const active = id === stage;
          const index = DISCOVERY_STAGES.indexOf(id);
          const currentIndex = DISCOVERY_STAGES.indexOf(stage);
          // Visited stages (and all stages once locked) are clickable for review / jump-back.
          const reachable = index <= currentIndex || locked;
          return (
            <Button
              key={id}
              id={ids.field(`stage-${id}`)}
              type="button"
              size="small"
              variant={active ? 'contained' : 'outlined'}
              color={active ? 'primary' : 'inherit'}
              disabled={!reachable || !onSelectStage}
              aria-current={active ? 'step' : undefined}
              onClick={() => {
                if (!reachable || !onSelectStage) return;
                onSelectStage(id);
              }}
              sx={{
                borderRadius: 999,
                textTransform: 'none',
                fontWeight: active ? 700 : 500,
                px: 1.5,
              }}
            >
              {discoveryStageMeta[id].label}
            </Button>
          );
        })}
      </Box>

      <Callout
        id={ids.field('stage-callout')}
        tone="info"
        title={stageMeta.title}
        body={stageMeta.body}
      />

      {stage === 'freeform' ? (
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
                label="Pain summary (who, frequency, consequence)"
                value={freePain}
                onChange={setFreePain}
                presentation="question"
                multiline
                minRows={2}
              />
              <Button
                id={ids.field('add-freeform')}
                variant="outlined"
                disabled={
                  freeformCount >= FREEFORM_IDEA_CAP || !freeTitle.trim() || !freePain.trim()
                }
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
          <IdeaCards
            ideas={(value.ideas || []).filter((i) => i.sources.includes('founder_freeform'))}
            empty="Add at least one freeform seed to continue."
          />
        </Stack>
      ) : null}

      {stage === 'questionnaire' ? (
        <Stack spacing={2}>
          <Typography variant="subtitle1" fontWeight={700}>
            Framework questionnaire · {frameworkLabel}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Choose the best option for each prompt. Add optional freeform detail anytime — required
            when you pick Other.
          </Typography>
          {(value.probes || []).map((probe) => (
            <Stack
              key={probe.id}
              spacing={1.25}
              sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}
            >
              <LabeledSelectField
                id={ids.field(probe.id)}
                name={probe.id}
                label={probe.prompt}
                value={probe.selectedOption || ''}
                options={(probe.options || [])
                  .filter((option) => option.value && option.label)
                  .map((option) => ({ value: option.value, label: option.label }))}
                onChange={(next) => patchProbe(probe.id, { selectedOption: next })}
                required
              />
              <LabeledTextField
                id={ids.field(`${probe.id}-freeform`)}
                name={`${probe.id}-freeform`}
                label={
                  probe.selectedOption === 'other'
                    ? 'Freeform detail (required for Other)'
                    : 'Optional freeform detail'
                }
                value={probe.freeformNote || ''}
                onChange={(next) => patchProbe(probe.id, { freeformNote: next })}
                presentation="question"
                multiline
                minRows={2}
                required={probe.selectedOption === 'other'}
                placeholder="Add nuance, names, dollar amounts, or incident specifics…"
              />
            </Stack>
          ))}
          {!value.probes?.length ? (
            <Alert severity="warning">
              Questionnaire not loaded yet — continue from freeform after locking a framework.
            </Alert>
          ) : null}
        </Stack>
      ) : null}

      {stage === 'refine' ? (
        <Stack spacing={2}>
          <Typography variant="subtitle1" fontWeight={700}>
            Refine & draft
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Generate initial drafts, mark tarpits, and flag common early-founder errors against
            boundary + pathway constraints.
          </Typography>
          {!locked ? (
            <Button
              id={ids.field('run-refine')}
              variant="contained"
              disabled={refining || !(value.ideas || []).length}
              onClick={onRefine}
            >
              {refining ? 'Refining…' : ideationCopy.discoveryRefine}
            </Button>
          ) : null}
          <IdeaCards
            ideas={value.ideas || []}
            showDraft
            empty="No ideas to refine yet — go back and add freeform seeds."
          />
        </Stack>
      ) : null}

      {stage === 'research' ? (
        <Stack spacing={1.5}>
          <Typography variant="subtitle1" fontWeight={700}>
            Tasks & research agents
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Work framework field tasks and launch research agents per generated research row below.
            Depth defaults to {(value.researchConfig || defaultResearchConfig()).depth}.
          </Typography>
          <Callout
            id={ids.field('research-hint')}
            tone="info"
            title="Async research"
            body={ideationCopy.researchMayTakeMinutes}
          />
          {researchStatus ? (
            <Alert severity={researchStatus === 'succeeded' ? 'success' : 'info'}>
              Last research status: {researchStatus}
            </Alert>
          ) : null}
        </Stack>
      ) : null}

      {showTaskTable ? (
        <DiscoveryTaskTable
          tasks={tasks}
          locked={locked}
          researching={researching}
          researchingTaskId={researchingTaskId}
          onPatchTask={patchTask}
          onRunResearchTask={onRunResearchTask}
        />
      ) : null}

      {stage === 'final' ? (
        <Stack spacing={2}>
          <Typography variant="subtitle1" fontWeight={700}>
            Final data-driven ideas
          </Typography>
          {!locked ? (
            <Button
              id={ids.field('run-finalize')}
              variant="contained"
              disabled={finalizing || !(value.ideas || []).length}
              onClick={onFinalize}
            >
              {finalizing ? 'Finalizing…' : ideationCopy.discoveryFinalize}
            </Button>
          ) : null}
          <IdeaCards
            ideas={value.ideas || []}
            showFinal
            empty="Finalize ideas after research (or skip research) before locking Discovery."
          />
        </Stack>
      ) : null}
    </Stack>
  );
}

function DiscoveryTaskTable({
  tasks,
  locked,
  researching,
  researchingTaskId,
  onPatchTask,
  onRunResearchTask,
}: {
  tasks: DiscoveryTask[];
  locked: boolean;
  researching: boolean;
  researchingTaskId?: string | null;
  onPatchTask: (taskId: string, patch: Partial<DiscoveryTask>) => void;
  onRunResearchTask: (task: DiscoveryTask) => void;
}) {
  const ids = ideationIds.section('discovery');
  if (!tasks.length) {
    return (
      <Typography variant="body2" color="text.secondary">
        Task table will populate after freeform seeds (framework + research rows).
      </Typography>
    );
  }

  return (
    <Box id={ids.field('task-table')} sx={{ overflowX: 'auto' }}>
      <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
        Discovery task table ({tasks.length})
      </Typography>
      <Table size="small" aria-label="Discovery tasks">
        <TableHead>
          <TableRow>
            <TableCell>Type</TableCell>
            <TableCell>Task</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Notes / interview responses</TableCell>
            <TableCell align="right">Action</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {tasks.map((task) => {
            const running = researching && researchingTaskId === task.id;
            return (
              <TableRow key={task.id} id={ids.field(`task-${task.id}`)}>
                <TableCell sx={{ verticalAlign: 'top', whiteSpace: 'nowrap' }}>
                  <Chip
                    size="small"
                    color={task.kind === 'research' ? 'primary' : 'default'}
                    variant="outlined"
                    label={task.kind === 'research' ? 'Research' : 'Framework'}
                  />
                </TableCell>
                <TableCell sx={{ verticalAlign: 'top', minWidth: 220 }}>
                  <Typography variant="body2" fontWeight={600}>
                    {task.title}
                  </Typography>
                  {task.description ? (
                    <Typography variant="caption" color="text.secondary" display="block">
                      {task.description}
                    </Typography>
                  ) : null}
                </TableCell>
                <TableCell sx={{ verticalAlign: 'top' }}>
                  <Chip size="small" color={STATUS_COLOR[task.status]} label={task.status} />
                </TableCell>
                <TableCell sx={{ verticalAlign: 'top', minWidth: 220 }}>
                  {task.kind === 'framework' && task.frameworkTaskType !== 'questionnaire' ? (
                    <LabeledTextField
                      id={ids.field(`task-notes-${task.id}`)}
                      labelId={ids.fieldLabel(`task-notes-${task.id}`)}
                      name={`task-notes-${task.id}`}
                      label={
                        task.frameworkTaskType === 'customer_interview'
                          ? 'Interview responses'
                          : 'Task notes'
                      }
                      value={task.notes || ''}
                      onChange={(next) => {
                        const trimmed = next.trim();
                        let nextStatus = task.status;
                        if (!trimmed) {
                          nextStatus = 'todo';
                        } else if (task.status === 'todo' || task.status === 'done') {
                          // Notes alone never complete the row — Mark done does.
                          nextStatus = 'in_progress';
                        }
                        onPatchTask(task.id, { notes: next, status: nextStatus });
                      }}
                      presentation="question"
                      multiline
                      minRows={2}
                      placeholder={
                        task.frameworkTaskType === 'customer_interview'
                          ? 'Paste interview responses…'
                          : 'Add notes…'
                      }
                    />
                  ) : (
                    <Typography variant="caption" color="text.secondary">
                      {task.kind === 'research'
                        ? task.jobId
                          ? `Job ${task.jobId.slice(0, 8)}…`
                          : 'Launch agent when ready'
                        : 'Tracked via questionnaire stage'}
                    </Typography>
                  )}
                </TableCell>
                <TableCell align="right" sx={{ verticalAlign: 'top', whiteSpace: 'nowrap' }}>
                  {task.kind === 'research' ? (
                    <Button
                      id={ids.field(`launch-${task.id}`)}
                      size="small"
                      variant="contained"
                      disabled={locked || researching}
                      onClick={() => onRunResearchTask(task)}
                    >
                      {running ? 'Running…' : ideationCopy.discoveryLaunchResearchTask}
                    </Button>
                  ) : task.frameworkTaskType !== 'questionnaire' ? (
                    <Button
                      id={ids.field(`mark-done-${task.id}`)}
                      size="small"
                      variant={task.status === 'done' ? 'contained' : 'outlined'}
                      disabled={locked || !task.notes?.trim() || task.status === 'done'}
                      onClick={() => onPatchTask(task.id, { status: 'done' })}
                    >
                      {task.status === 'done' ? 'Done' : 'Mark done'}
                    </Button>
                  ) : (
                    <Typography variant="caption" color="text.secondary">
                      —
                    </Typography>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Box>
  );
}

function IdeaCards({
  ideas,
  empty,
  showDraft,
  showFinal,
}: {
  ideas: ProblemIdea[];
  empty: string;
  showDraft?: boolean;
  showFinal?: boolean;
}) {
  const ids = ideationIds.section('discovery');
  if (!ideas.length) {
    return (
      <Typography variant="body2" color="text.secondary">
        {empty}
      </Typography>
    );
  }

  return (
    <Stack id={ids.field('backlog')} spacing={1.5}>
      <Typography variant="subtitle1" fontWeight={700}>
        Backlog ({ideas.length})
      </Typography>
      {ideas.map((idea) => (
        <Box
          key={idea.id}
          id={ids.field(`idea-${idea.id}`)}
          sx={{
            p: 2,
            border: '1px solid',
            borderColor: idea.isTarpit ? 'error.light' : 'divider',
            borderRadius: 2,
          }}
        >
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            flexWrap="wrap"
            useFlexGap
            sx={{ mb: 1 }}
          >
            <Typography variant="subtitle2" fontWeight={700} sx={{ mr: 1 }}>
              {idea.title}
            </Typography>
            <Chip size="small" label={idea.maturity || 'seed'} />
            {idea.isTarpit ? <Chip size="small" color="error" label="Tarpit" /> : null}
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            {showFinal && idea.finalStatement
              ? idea.finalStatement
              : showDraft && idea.draftStatement
                ? idea.draftStatement
                : idea.painSummary}
          </Typography>
          {(idea.flags || []).length ? (
            <Stack direction="row" flexWrap="wrap" useFlexGap spacing={1} sx={{ mb: 1 }}>
              {idea.flags!.map((flag, index) => (
                <Chip
                  key={`${idea.id}-flag-${index}`}
                  size="small"
                  color={FLAG_COLOR[flag.severity] || 'default'}
                  variant="outlined"
                  label={`${flag.code}: ${flag.message}`}
                  sx={{
                    height: 'auto',
                    maxWidth: '100%',
                    '& .MuiChip-label': { whiteSpace: 'normal', py: 0.5 },
                  }}
                />
              ))}
            </Stack>
          ) : null}
          <Stack direction="row" flexWrap="wrap" useFlexGap spacing={1} alignItems="center">
            <Typography variant="caption" color="text.secondary" sx={{ mr: 0.5 }}>
              Source:
            </Typography>
            {(idea.sources || []).map((source) => (
              <Chip
                key={`${idea.id}-${source}`}
                size="small"
                variant="outlined"
                color={
                  source.startsWith('founder_') || source === 'probe_answer' ? 'default' : 'primary'
                }
                label={PROBLEM_SOURCE_LABELS[source] || source}
              />
            ))}
          </Stack>
        </Box>
      ))}
    </Stack>
  );
}
