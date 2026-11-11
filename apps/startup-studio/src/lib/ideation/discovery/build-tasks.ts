import type {
  DiscoveryTask,
  ProblemIdea,
  ResearchRunConfig,
} from '@/lib/ideation/artifacts/backlog-schema';
import type { IdeationFrameworkId } from '@/lib/ideation/artifacts/framework-schema';

type BuildTasksInput = {
  ideas: ProblemIdea[];
  frameworkId: IdeationFrameworkId;
  frameworkLabel: string;
  researchConfig: ResearchRunConfig;
  existing?: DiscoveryTask[];
  questionnaireComplete?: boolean;
};

function founderSeeds(ideas: ProblemIdea[]): ProblemIdea[] {
  return ideas
    .filter(
      (idea) =>
        idea.sources.includes('founder_freeform') ||
        idea.sources.includes('founder_field_audit') ||
        idea.sources.includes('founder_peer_interview'),
    )
    .slice(0, 5);
}

function preserveStatus(
  existing: DiscoveryTask[] | undefined,
  next: DiscoveryTask,
): DiscoveryTask {
  const prior = existing?.find((task) => task.id === next.id);
  if (!prior) return next;
  return {
    ...next,
    status: prior.status,
    notes: prior.notes ?? next.notes,
    jobId: prior.jobId ?? next.jobId,
  };
}

const RESEARCH_LABELS: Record<ResearchRunConfig['tasks'][number]['type'], string> = {
  g2_capterra: 'G2 / Capterra review scrape',
  reddit_forum: 'Reddit / forum pain cluster',
  regulatory_monitor: 'Regulatory / mandate monitor',
  custom: 'Custom research brief',
};

/** Build framework field tasks + research agent tasks for the discovery task table. */
export function buildDiscoveryTasks(input: BuildTasksInput): DiscoveryTask[] {
  const seeds = founderSeeds(input.ideas);
  const tasks: DiscoveryTask[] = [];

  tasks.push(
    preserveStatus(input.existing, {
      id: 'fw_questionnaire',
      kind: 'framework',
      title: `Complete ${input.frameworkLabel} questionnaire`,
      description: 'Answer pathway follow-ups with select choices + optional freeform notes.',
      status: input.questionnaireComplete ? 'done' : 'todo',
      frameworkTaskType: 'questionnaire',
    }),
  );

  for (const idea of seeds) {
    tasks.push(
      preserveStatus(input.existing, {
        id: `fw_interview_${idea.id}`,
        kind: 'framework',
        title: `Fill customer interview responses · ${idea.title}`,
        description:
          'Capture past-behavior interview notes that corroborate this seed (who, trigger, workaround).',
        status: 'todo',
        ideaId: idea.id,
        frameworkTaskType: 'customer_interview',
      }),
    );
    tasks.push(
      preserveStatus(input.existing, {
        id: `fw_peer_${idea.id}`,
        kind: 'framework',
        title: `Log peer pain corroboration · ${idea.title}`,
        description: 'Note peers/customers outside your employer who feel the same pain.',
        status: 'todo',
        ideaId: idea.id,
        frameworkTaskType: 'peer_pain_log',
      }),
    );
  }

  tasks.push(
    preserveStatus(input.existing, {
      id: 'fw_spreadsheet_audit',
      kind: 'framework',
      title: 'Spreadsheet / workflow audit',
      description: 'Log the manual steps, tools, and hours in the current workaround.',
      status: 'todo',
      frameworkTaskType: 'spreadsheet_audit',
    }),
  );

  const researchTasks = input.researchConfig.tasks || [];
  for (const research of researchTasks) {
    if (!research.enabled && research.type === 'regulatory_monitor') {
      if (input.frameworkId !== 'regulatory_shift') continue;
    }
    const focusIdeas = seeds.length ? seeds : [{ id: 'general', title: 'search boundary' } as ProblemIdea];
    for (const idea of focusIdeas.slice(0, 3)) {
      const id = `rs_${research.id}_${idea.id}`;
      tasks.push(
        preserveStatus(input.existing, {
          id,
          kind: 'research',
          title: `${RESEARCH_LABELS[research.type]} · ${idea.title}`,
          description: `Launch the ${research.type.replace(/_/g, ' ')} agent against this idea / boundary.`,
          status: 'todo',
          ideaId: idea.id === 'general' ? undefined : idea.id,
          researchTaskId: research.id,
          researchType: research.type,
        }),
      );
    }
  }

  // Deduplicate by id while preferring preserved status order.
  const byId = new Map<string, DiscoveryTask>();
  for (const task of tasks) byId.set(task.id, task);
  return [...byId.values()];
}

export function patchDiscoveryTask(
  tasks: DiscoveryTask[],
  taskId: string,
  patch: Partial<DiscoveryTask>,
): DiscoveryTask[] {
  return tasks.map((task) => (task.id === taskId ? { ...task, ...patch } : task));
}
