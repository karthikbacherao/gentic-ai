'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {
  ideationCopy,
  ideationExplainers,
  ideationFrameworkLibrary,
  ideationIds,
  ideationSectionIds,
  ideationStepper,
  type IdeationCmsSectionId,
} from '@/cms/ideation';
import { SectionExplainer } from '@/components/dashboard/SectionExplainer';
import { StageStepFooter } from '@/components/dashboard/StageStepFooter';
import {
  countFreeformIdeas,
  defaultResearchConfig,
  emptyBacklogDraft,
  nextDiscoveryStage,
  previousDiscoveryStage,
  type BacklogDraft,
  type DiscoveryStage,
  type DiscoveryTask,
} from '@/lib/ideation/artifacts/backlog-schema';
import {
  emptyBoundaryDraft,
  type BoundaryDraft,
} from '@/lib/ideation/artifacts/boundary-schema';
import {
  emptyFrameworkDraft,
  type FrameworkDraft,
} from '@/lib/ideation/artifacts/framework-schema';
import { FREEFORM_IDEA_CAP, SHORTLIST_MAX, SHORTLIST_MIN } from '@/lib/ideation/artifacts/keys';
import {
  emptyHypothesesDraft,
  type HypothesesDraft,
} from '@/lib/ideation/artifacts/phase2-master-schema';
import { emptyTriageDraft, type TriageDraft } from '@/lib/ideation/artifacts/triage-schema';
import {
  buildFrameworkQuestionnaire,
  questionnaireComplete,
} from '@/lib/ideation/discovery/framework-questionnaire';
import { countFinalIdeas } from '@/lib/ideation/discovery/finalize-ideas';
import { buildDiscoveryTasks } from '@/lib/ideation/discovery/build-tasks';
import { prefillHypothesisMatrices } from '@/lib/ideation/discovery/prefill-hypotheses';
import { BoundarySection } from './BoundarySection';
import { DiscoverySection } from './DiscoverySection';
import { FrameworkSection } from './FrameworkSection';
import { HypothesesForm, HypothesesReport } from './HypothesesSection';
import { TriageSection } from './TriageSection';

export type IdeationScreen = 'explainer' | 'form' | 'tasks' | 'diagnosis' | 'report';

type SaveDraftOptions = {
  /** When false, back/nav saves do not disable Continue. Default true. */
  trackSaving?: boolean;
};

type Props = {
  initialSectionId?: IdeationCmsSectionId;
  initialScreen?: IdeationScreen;
};

const SECTION_API: Record<IdeationCmsSectionId, string> = {
  boundary: '/api/ideation/steps/boundary',
  framework: '/api/ideation/steps/framework',
  discovery: '/api/ideation/steps/discovery',
  triage: '/api/ideation/steps/triage',
  hypotheses: '/api/ideation/steps/hypotheses',
};

function isIdeationSectionId(value: string | undefined | null): value is IdeationCmsSectionId {
  return Boolean(value && (ideationSectionIds as readonly string[]).includes(value));
}

function isIdeationScreen(value: string | undefined | null): value is IdeationScreen {
  return (
    value === 'explainer' ||
    value === 'form' ||
    value === 'tasks' ||
    value === 'diagnosis' ||
    value === 'report'
  );
}

function workingScreenFor(sectionId: IdeationCmsSectionId): IdeationScreen {
  if (sectionId === 'discovery') return 'tasks';
  if (sectionId === 'triage') return 'diagnosis';
  return 'form';
}

function landingScreenForSection(
  id: IdeationCmsSectionId,
  locked: boolean,
): IdeationScreen {
  if (!locked) return 'explainer';
  if (id === 'hypotheses') return 'report';
  if (id === 'triage') return 'diagnosis';
  if (id === 'discovery') return 'tasks';
  return 'form';
}

export function IdeationSectionFlow({
  initialSectionId = 'boundary',
  initialScreen = 'explainer',
}: Props) {
  const router = useRouter();
  const [sectionId, setSectionId] = React.useState<IdeationCmsSectionId>(initialSectionId);
  const [screen, setScreen] = React.useState<IdeationScreen>(initialScreen);

  const [boundaryDraft, setBoundaryDraft] = React.useState<BoundaryDraft>(emptyBoundaryDraft());
  const [boundaryLocked, setBoundaryLocked] = React.useState(false);
  const [frameworkDraft, setFrameworkDraft] = React.useState<FrameworkDraft>(emptyFrameworkDraft());
  const [frameworkLocked, setFrameworkLocked] = React.useState(false);
  const [discoveryDraft, setDiscoveryDraft] = React.useState<BacklogDraft>(emptyBacklogDraft());
  const [discoveryLocked, setDiscoveryLocked] = React.useState(false);
  const [triageDraft, setTriageDraft] = React.useState<TriageDraft>(emptyTriageDraft());
  const [triageLocked, setTriageLocked] = React.useState(false);
  const [hypothesesDraft, setHypothesesDraft] =
    React.useState<HypothesesDraft>(emptyHypothesesDraft());
  const [hypothesesLocked, setHypothesesLocked] = React.useState(false);

  const [interviewTargetCount, setInterviewTargetCount] = React.useState<number | undefined>();
  const [validationUnlocked, setValidationUnlocked] = React.useState(false);

  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [loadingState, setLoadingState] = React.useState(true);
  const [researching, setResearching] = React.useState(false);
  const [researchingTaskId, setResearchingTaskId] = React.useState<string | null>(null);
  const [researchStatus, setResearchStatus] = React.useState<string | null>(null);
  const [refining, setRefining] = React.useState(false);
  const [finalizing, setFinalizing] = React.useState(false);
  const [scoringTriage, setScoringTriage] = React.useState(false);
  const triageScoredRef = React.useRef(false);

  const sectionIndex = ideationStepper.sections.findIndex((s) => s.id === sectionId);
  const ids = ideationIds.section(sectionId);
  const explainer = ideationExplainers[sectionId];

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch('/api/ideation/state', { credentials: 'same-origin' });
        if (!response.ok) return;
        const data = (await response.json()) as {
          ideation?: { currentStep?: string; currentScreen?: string; status?: string };
          phase1Preview?: { interviewTargetCount?: number };
          boundary?: { draft?: BoundaryDraft; locked?: boolean };
          framework?: { draft?: FrameworkDraft; locked?: boolean };
          discovery?: { draft?: BacklogDraft; locked?: boolean };
          triage?: { draft?: TriageDraft; locked?: boolean };
          hypotheses?: { draft?: HypothesesDraft; locked?: boolean };
        };
        if (cancelled) return;

        if (data.boundary?.draft) {
          setBoundaryDraft({ ...emptyBoundaryDraft(), ...data.boundary.draft });
        }
        if (data.boundary?.locked) setBoundaryLocked(true);
        if (data.framework?.draft) {
          setFrameworkDraft({ ...emptyFrameworkDraft(), ...data.framework.draft });
        }
        if (data.framework?.locked) setFrameworkLocked(true);
        if (data.discovery?.draft) {
          setDiscoveryDraft({
            ...emptyBacklogDraft(),
            ...data.discovery.draft,
            researchConfig: data.discovery.draft.researchConfig || defaultResearchConfig(),
          });
        }
        if (data.discovery?.locked) setDiscoveryLocked(true);
        if (data.triage?.draft) {
          setTriageDraft({ ...emptyTriageDraft(), ...data.triage.draft });
          if ((data.triage.draft.ranked || []).length) triageScoredRef.current = true;
        }
        if (data.triage?.locked) setTriageLocked(true);
        if (data.hypotheses?.draft) {
          setHypothesesDraft({ ...emptyHypothesesDraft(), ...data.hypotheses.draft });
        }
        if (data.hypotheses?.locked) {
          setHypothesesLocked(true);
          setValidationUnlocked(true);
        }
        if (data.phase1Preview?.interviewTargetCount) {
          setInterviewTargetCount(data.phase1Preview.interviewTargetCount);
        }

        const step = data.ideation?.currentStep;
        const nextScreen = data.ideation?.currentScreen;
        if (isIdeationSectionId(step)) setSectionId(step);
        if (isIdeationScreen(nextScreen)) {
          // Normalize legacy/generic "form" cursors onto the section's working screen.
          if (nextScreen === 'form' && step === 'discovery') setScreen('tasks');
          else if (nextScreen === 'form' && step === 'triage') setScreen('diagnosis');
          else setScreen(nextScreen);
        } else if (isIdeationSectionId(step)) {
          const locks: Record<IdeationCmsSectionId, boolean> = {
            boundary: Boolean(data.boundary?.locked),
            framework: Boolean(data.framework?.locked),
            discovery: Boolean(data.discovery?.locked),
            triage: Boolean(data.triage?.locked),
            hypotheses: Boolean(data.hypotheses?.locked),
          };
          setScreen(landingScreenForSection(step, locks[step]));
        }
      } finally {
        if (!cancelled) setLoadingState(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const skipScrollOnHydrate = React.useRef(true);
  React.useEffect(() => {
    if (loadingState) return;
    if (skipScrollOnHydrate.current) {
      skipScrollOnHydrate.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [sectionId, screen, loadingState]);

  React.useEffect(() => {
    if (loadingState) return;
    if (sectionId !== 'triage' || screen !== 'diagnosis') return;
    if (triageLocked || triageScoredRef.current || (triageDraft.ranked || []).length) return;

    let cancelled = false;
    (async () => {
      setScoringTriage(true);
      setError(null);
      try {
        const response = await fetch('/api/ideation/steps/triage', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ action: 'score' }),
        });
        const data = (await response.json().catch(() => null)) as {
          error?: string;
          draft?: TriageDraft;
        } | null;
        if (cancelled) return;
        if (!response.ok) {
          setError(data?.error || 'Could not score triage');
          return;
        }
        if (data?.draft) {
          setTriageDraft({ ...emptyTriageDraft(), ...data.draft });
          triageScoredRef.current = true;
        }
      } catch {
        if (!cancelled) setError('Network error while scoring triage');
      } finally {
        if (!cancelled) setScoringTriage(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loadingState, sectionId, screen, triageLocked, triageDraft.ranked]);

  React.useEffect(() => {
    if (loadingState) return;
    if (sectionId !== 'hypotheses') return;
    if (hypothesesLocked) return;
    if ((hypothesesDraft.matrices || []).length) return;
    const shortlist = triageDraft.shortlistedIdeaIds || [];
    if (!shortlist.length) return;

    const frameworkId = frameworkDraft.selectedFramework;
    const matrices = prefillHypothesisMatrices({
      shortlistedIdeaIds: shortlist,
      ideas: discoveryDraft.ideas || [],
      probes: (discoveryDraft.probes || []).map((probe) => ({
        id: probe.id,
        prompt: probe.prompt,
        answer: probe.answer,
      })),
      frameworkLabel: frameworkId
        ? ideationFrameworkLibrary[frameworkId].title
        : undefined,
      grid: {
        acvFloorUsd: boundaryDraft.opportunityGridSpec?.acvFloorUsd,
        targetBuyerClass: boundaryDraft.opportunityGridSpec?.targetBuyerClass,
        targetVertical: boundaryDraft.opportunityGridSpec?.targetVertical,
      },
    });
    setHypothesesDraft({ matrices, activeIndex: 0 });
  }, [
    loadingState,
    sectionId,
    hypothesesLocked,
    hypothesesDraft.matrices,
    triageDraft.shortlistedIdeaIds,
    discoveryDraft.ideas,
    discoveryDraft.probes,
    frameworkDraft.selectedFramework,
    boundaryDraft.opportunityGridSpec,
  ]);

  function sectionComplete(id: string) {
    if (id === 'boundary') return boundaryLocked;
    if (id === 'framework') return frameworkLocked;
    if (id === 'discovery') return discoveryLocked;
    if (id === 'triage') return triageLocked;
    if (id === 'hypotheses') return hypothesesLocked;
    return false;
  }

  function canVisitSection(targetIndex: number) {
    if (targetIndex <= sectionIndex) return true;
    return ideationStepper.sections
      .slice(0, targetIndex)
      .every((section) => sectionComplete(section.id));
  }

  function goToSection(targetId: IdeationCmsSectionId) {
    const targetIndex = ideationStepper.sections.findIndex((s) => s.id === targetId);
    if (targetIndex < 0 || !canVisitSection(targetIndex)) return;
    setSectionId(targetId);
    setScreen(landingScreenForSection(targetId, sectionComplete(targetId)));
    setError(null);
  }

  function goNextSection() {
    const next = ideationStepper.sections[sectionIndex + 1];
    if (!next) return;
    setSectionId(next.id as IdeationCmsSectionId);
    setScreen('explainer');
    setError(null);
  }

  function draftFor(section: IdeationCmsSectionId) {
    if (section === 'boundary') return boundaryDraft;
    if (section === 'framework') return frameworkDraft;
    if (section === 'discovery') return discoveryDraft;
    if (section === 'triage') return triageDraft;
    return hypothesesDraft;
  }

  async function saveDraft(
    section: IdeationCmsSectionId,
    nextScreen: string,
    options: SaveDraftOptions = {},
  ) {
    const trackSaving = options.trackSaving !== false;
    if (trackSaving) setSaving(true);
    setError(null);
    try {
      const response = await fetch(SECTION_API[section], {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ draft: draftFor(section), screen: nextScreen }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error || 'Could not save draft');
        return false;
      }
      return true;
    } catch {
      setError('Network error while saving draft');
      return false;
    } finally {
      if (trackSaving) setSaving(false);
    }
  }

  async function lockSection(section: IdeationCmsSectionId) {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(SECTION_API[section], {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ draft: draftFor(section) }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        unlockMarketResearch?: boolean;
        unlockValidation?: boolean;
        payload?: { phase3Gateway?: { interviewTargetCount?: number } };
        details?: { formErrors?: string[]; fieldErrors?: Record<string, string[]> };
      } | null;
      if (!response.ok) {
        const fieldMsg = data?.details?.fieldErrors
          ? Object.values(data.details.fieldErrors).flat()[0]
          : null;
        setError(fieldMsg || data?.error || `Could not lock ${section}`);
        return false;
      }
      if (section === 'boundary') setBoundaryLocked(true);
      if (section === 'framework') setFrameworkLocked(true);
      if (section === 'discovery') setDiscoveryLocked(true);
      if (section === 'triage') setTriageLocked(true);
      if (section === 'hypotheses') {
        setHypothesesLocked(true);
        setValidationUnlocked(
          Boolean(data?.unlockMarketResearch ?? data?.unlockValidation),
        );
        const target = data?.payload?.phase3Gateway?.interviewTargetCount;
        if (target) setInterviewTargetCount(target);
        setScreen('report');
        return true;
      }
      goNextSection();
      return true;
    } catch {
      setError(`Network error while locking ${section}`);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function runResearchTask(task: DiscoveryTask) {
    setResearching(true);
    setResearchingTaskId(task.id);
    setError(null);
    setResearchStatus('queued');
    try {
      const draft = {
        ...discoveryDraft,
        researchConfig: discoveryDraft.researchConfig || defaultResearchConfig(),
        tasks: (discoveryDraft.tasks || []).map((row) =>
          row.id === task.id ? { ...row, status: 'in_progress' as const } : row,
        ),
      };
      setDiscoveryDraft(draft);
      const response = await fetch('/api/ideation/research/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          draft,
          taskId: task.id,
          researchTaskId: task.researchTaskId,
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        jobId?: string;
        status?: string;
        draft?: BacklogDraft;
      } | null;
      if (!response.ok) {
        setError(data?.error || 'Could not start research');
        setResearchStatus(null);
        return;
      }
      if (data?.draft) setDiscoveryDraft({ ...emptyBacklogDraft(), ...data.draft });
      setResearchStatus(data?.status || 'running');
      if (data?.status === 'succeeded' || !data?.jobId) return;

      await pollResearchJob(data.jobId);
    } catch {
      setError('Network error while starting research');
      setResearchStatus(null);
    } finally {
      setResearching(false);
      setResearchingTaskId(null);
    }
  }

  async function pollResearchJob(jobId: string) {
    for (let attempt = 0; attempt < 60; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 2500));
      try {
        const response = await fetch(`/api/ideation/research/${jobId}`, {
          credentials: 'same-origin',
        });
        const data = (await response.json().catch(() => null)) as {
          error?: string;
          job?: { status?: string };
          draft?: BacklogDraft;
        } | null;
        if (!response.ok) {
          setError(data?.error || 'Research poll failed');
          return;
        }
        const status = data?.job?.status || null;
        setResearchStatus(status);
        if (data?.draft) {
          setDiscoveryDraft({ ...emptyBacklogDraft(), ...data.draft });
        } else if (
          (status === 'succeeded' || status === 'failed' || status === 'cancelled') &&
          researchingTaskId
        ) {
          setDiscoveryDraft((prev) => ({
            ...prev,
            tasks: (prev.tasks || []).map((task) =>
              task.id === researchingTaskId
                ? {
                    ...task,
                    status: status === 'succeeded' ? 'done' : 'failed',
                    jobId: jobId,
                  }
                : task,
            ),
          }));
        }
        if (status === 'succeeded' || status === 'failed' || status === 'cancelled') return;
      } catch {
        setError('Network error while polling research');
        return;
      }
    }
    setError('Research is still running. You can leave and return later.');
  }

  function addFreeformIdea(idea: { title: string; painSummary: string }) {
    if (countFreeformIdeas(discoveryDraft.ideas || []) >= FREEFORM_IDEA_CAP) {
      setError(`Freeform ideas are capped at ${FREEFORM_IDEA_CAP}.`);
      return;
    }
    const id = `ff_${Date.now()}`;
    setDiscoveryDraft({
      ...discoveryDraft,
      discoveryStage: discoveryDraft.discoveryStage || 'freeform',
      ideas: [
        ...(discoveryDraft.ideas || []),
        {
          id,
          title: idea.title,
          painSummary: idea.painSummary,
          sources: ['founder_freeform'],
          evidenceRefs: [],
          tags: [],
          maturity: 'seed',
          flags: [],
        },
      ],
    });
    setError(null);
  }

  async function runDiscoveryAction(
    action: 'refine' | 'finalize',
    draftOverride?: BacklogDraft,
  ): Promise<BacklogDraft | null> {
    if (action === 'refine') setRefining(true);
    else setFinalizing(true);
    setError(null);
    try {
      const payload = draftOverride || discoveryDraft;
      const response = await fetch('/api/ideation/steps/discovery', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          action,
          draft: payload,
          screen: 'tasks',
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        draft?: BacklogDraft;
      } | null;
      if (!response.ok) {
        setError(data?.error || `Could not ${action} discovery ideas`);
        return null;
      }
      const next = data?.draft
        ? { ...emptyBacklogDraft(), ...data.draft }
        : payload;
      setDiscoveryDraft(next);
      return next;
    } catch {
      setError(`Network error while running discovery ${action}`);
      return null;
    } finally {
      if (action === 'refine') setRefining(false);
      else setFinalizing(false);
    }
  }

  async function persistDiscoveryDraft(draft: BacklogDraft) {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(SECTION_API.discovery, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ draft, screen: 'tasks' }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error || 'Could not save draft');
        return false;
      }
      return true;
    } catch {
      setError('Network error while saving draft');
      return false;
    } finally {
      setSaving(false);
    }
  }

  function continueFromExplainer() {
    setScreen(workingScreenFor(sectionId));
    setError(null);
  }

  function backFromWorking() {
    setError(null);
    if (sectionId === 'discovery' && !discoveryLocked) {
      const prev = previousDiscoveryStage(discoveryDraft.discoveryStage || 'freeform');
      if (prev) {
        const nextDraft = { ...discoveryDraft, discoveryStage: prev };
        setDiscoveryDraft(nextDraft);
        void saveDraft('discovery', 'tasks', { trackSaving: false });
        return;
      }
    }
    setScreen('explainer');
    void saveDraft(sectionId, 'explainer', { trackSaving: false });
  }

  async function advanceDiscoveryStage() {
    const stage = discoveryDraft.discoveryStage || 'freeform';

    if (stage === 'freeform') {
      if (countFreeformIdeas(discoveryDraft.ideas || []) < 1) {
        setError('Add at least one freeform founder idea before continuing');
        return;
      }
      const frameworkId = frameworkDraft.selectedFramework;
      const grid = boundaryDraft.opportunityGridSpec || {};
      if (!frameworkId) {
        setError('Lock a framework before generating pathway follow-ups');
        return;
      }
      // Always regenerate prompts from current freeform seeds; keep prior answers by id.
      const generated = buildFrameworkQuestionnaire({
        frameworkId,
        frameworkLabel: ideationFrameworkLibrary[frameworkId].title,
        vertical: grid.targetVertical || 'your vertical',
        buyer: grid.targetBuyerClass || 'your buyer',
        ideas: discoveryDraft.ideas || [],
      });
      const probes = generated.map((probe) => {
        const prior = (discoveryDraft.probes || []).find((p) => p.id === probe.id);
        return prior?.answer ? { ...probe, answer: prior.answer } : probe;
      });
      const researchConfig = discoveryDraft.researchConfig || defaultResearchConfig();
      const tasks = buildDiscoveryTasks({
        ideas: discoveryDraft.ideas || [],
        frameworkId,
        frameworkLabel: ideationFrameworkLibrary[frameworkId].title,
        researchConfig,
        existing: discoveryDraft.tasks,
        questionnaireComplete: false,
      });
      const nextDraft = {
        ...discoveryDraft,
        discoveryStage: nextDiscoveryStage(stage)!,
        probes,
        researchConfig,
        tasks,
      };
      setDiscoveryDraft(nextDraft);
      await persistDiscoveryDraft(nextDraft);
      return;
    }

    if (stage === 'questionnaire') {
      if (!questionnaireComplete(discoveryDraft.probes || [])) {
        setError('Answer every framework questionnaire prompt (at least a short paragraph each)');
        return;
      }
      const frameworkId = frameworkDraft.selectedFramework;
      const researchConfig = discoveryDraft.researchConfig || defaultResearchConfig();
      const tasks = frameworkId
        ? buildDiscoveryTasks({
            ideas: discoveryDraft.ideas || [],
            frameworkId,
            frameworkLabel: ideationFrameworkLibrary[frameworkId].title,
            researchConfig,
            existing: discoveryDraft.tasks,
            questionnaireComplete: true,
          })
        : discoveryDraft.tasks || [];
      const seed = {
        ...discoveryDraft,
        discoveryStage: 'refine' as DiscoveryStage,
        tasks,
        researchConfig,
      };
      const refined = await runDiscoveryAction('refine', seed);
      if (!refined) {
        setDiscoveryDraft(seed);
      }
      return;
    }

    if (stage === 'refine') {
      let current = discoveryDraft;
      const alreadyRefined = (current.ideas || []).some(
        (idea) => idea.maturity === 'initial_draft' || idea.draftStatement,
      );
      if (!alreadyRefined) {
        const refined = await runDiscoveryAction('refine', current);
        if (!refined) return;
        current = refined;
      }
      const nextDraft = { ...current, discoveryStage: 'research' as DiscoveryStage };
      setDiscoveryDraft(nextDraft);
      await persistDiscoveryDraft(nextDraft);
      return;
    }

    if (stage === 'research') {
      const seed = { ...discoveryDraft, discoveryStage: 'final' as DiscoveryStage };
      const finalized = await runDiscoveryAction('finalize', seed);
      if (!finalized) setDiscoveryDraft(seed);
      return;
    }

    if (stage === 'final') {
      let current = discoveryDraft;
      if (!countFinalIdeas(current.ideas || [])) {
        const finalized = await runDiscoveryAction('finalize', current);
        if (!finalized) return;
        current = finalized;
      }
      // lockSection reads discoveryDraft from state; sync first
      setDiscoveryDraft(current);
      setSaving(true);
      setError(null);
      try {
        const response = await fetch(SECTION_API.discovery, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ draft: current }),
        });
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        if (!response.ok) {
          setError(data?.error || 'Could not lock discovery');
          return;
        }
        setDiscoveryLocked(true);
        goNextSection();
      } catch {
        setError('Network error while locking discovery');
      } finally {
        setSaving(false);
      }
    }
  }

  async function continueWorking() {
    if (sectionId === 'boundary') {
      if (boundaryLocked) {
        goNextSection();
        return;
      }
      await lockSection('boundary');
      return;
    }
    if (sectionId === 'framework') {
      if (!frameworkDraft.selectedFramework) {
        setError('Select a framework to continue');
        return;
      }
      if (frameworkLocked) {
        goNextSection();
        return;
      }
      await lockSection('framework');
      return;
    }
    if (sectionId === 'discovery') {
      if (discoveryLocked) {
        goNextSection();
        return;
      }
      await advanceDiscoveryStage();
      return;
    }
    if (sectionId === 'triage') {
      const shortlist = triageDraft.shortlistedIdeaIds || [];
      if (shortlist.length < SHORTLIST_MIN || shortlist.length > SHORTLIST_MAX) {
        setError(`Shortlist must contain ${SHORTLIST_MIN}–${SHORTLIST_MAX} ideas`);
        return;
      }
      if (triageLocked) {
        goNextSection();
        return;
      }
      await lockSection('triage');
      return;
    }
    if (sectionId === 'hypotheses') {
      if (hypothesesLocked) {
        setScreen('report');
        return;
      }
      await lockSection('hypotheses');
    }
  }

  if (loadingState) {
    return (
      <Box id={ideationIds.page}>
        <Typography color="text.secondary">Loading Ideation…</Typography>
      </Box>
    );
  }

  const primaryLabel = (() => {
    if (sectionId === 'boundary') {
      return boundaryLocked ? 'Continue to Frameworks' : ideationCopy.boundaryConfirm;
    }
    if (sectionId === 'framework') {
      return frameworkLocked ? 'Continue to Discovery' : ideationCopy.frameworkSelect;
    }
    if (sectionId === 'discovery') {
      if (discoveryLocked) return 'Continue to Triage';
      const stage = discoveryDraft.discoveryStage || 'freeform';
      if (stage === 'final') return ideationCopy.discoveryLock;
      if (stage === 'refine') return 'Continue to research';
      if (stage === 'research') return 'Continue to final ideas';
      return ideationCopy.discoveryAdvance;
    }
    if (sectionId === 'triage') {
      return triageLocked ? 'Continue to Hypotheses' : ideationCopy.triageShortlist;
    }
    if (sectionId === 'hypotheses') {
      if (screen === 'report') {
        return ideationCopy.proceedToMarketResearch || ideationCopy.proceedToValidation;
      }
      return hypothesesLocked ? 'View unlock report' : ideationCopy.hypothesesLock;
    }
    return 'Continue';
  })();

  const stickyActionsSx = {
    position: 'sticky' as const,
    bottom: 0,
    zIndex: 2,
    mt: 3,
    py: 2,
    px: 1,
    mx: -1,
    bgcolor: 'background.paper',
    borderTop: '1px solid',
    borderColor: 'divider',
  };

  return (
    <Box id={ideationIds.page}>
      <Typography variant="h4" fontWeight={800} gutterBottom>
        {ideationStepper.title}
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        {ideationStepper.description}
      </Typography>

      <Box
        sx={{
          mb: 3,
          pb: 2,
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Box
          id={ideationIds.stepper.root}
          component="nav"
          aria-label="Ideation sections"
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 1,
          }}
        >
          {ideationStepper.sections.map((section, index) => {
            const active = section.id === sectionId;
            const complete = index < sectionIndex || sectionComplete(section.id);
            const reachable = canVisitSection(index);
            return (
              <Box
                key={section.id}
                id={ideationIds.stepper.step(section.id)}
                component={reachable ? 'button' : 'span'}
                type={reachable ? 'button' : undefined}
                aria-current={active ? 'step' : undefined}
                aria-disabled={!reachable}
                onClick={
                  reachable
                    ? () => goToSection(section.id as IdeationCmsSectionId)
                    : undefined
                }
                sx={{
                  appearance: 'none',
                  border: 0,
                  px: 1.5,
                  py: 0.75,
                  borderRadius: 999,
                  bgcolor: active
                    ? 'primary.main'
                    : complete
                      ? 'rgba(99,102,241,0.12)'
                      : 'grey.100',
                  color: active
                    ? 'primary.contrastText'
                    : reachable
                      ? 'text.primary'
                      : 'text.disabled',
                  typography: 'body2',
                  fontWeight: active ? 700 : 500,
                  cursor: reachable ? 'pointer' : 'default',
                  '&:hover': reachable
                    ? {
                        bgcolor: active ? 'primary.dark' : 'rgba(99,102,241,0.2)',
                      }
                    : undefined,
                }}
              >
                {index + 1}. {section.label}
              </Box>
            );
          })}
        </Box>
      </Box>

      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ display: { md: 'none' }, mb: 2 }}
      >
        Step {sectionIndex + 1} of {ideationStepper.sections.length} · {explainer.title}
      </Typography>

      {error ? (
        <Alert id={ids.error} severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : null}

      {screen === 'explainer' ? (
        <>
          <SectionExplainer
            id={ids.explainer}
            title={explainer.title}
            whyItMatters={explainer.whyItMatters}
            methodName={explainer.methodName}
            methodBlurb={explainer.methodBlurb}
            example={explainer.example}
            pitfalls={[...explainer.pitfalls]}
            successMetric={explainer.successMetric}
            visual={{ ...explainer.visual, id: ids.visual }}
          />
          <StageStepFooter
            primaryId={ids.continue}
            primaryLabel="Next"
            onPrimary={continueFromExplainer}
            onBack={
              sectionIndex > 0
                ? () => {
                    const prev = ideationStepper.sections[sectionIndex - 1];
                    goToSection(prev.id as IdeationCmsSectionId);
                    if (!sectionComplete(prev.id)) {
                      setScreen(workingScreenFor(prev.id as IdeationCmsSectionId));
                    }
                  }
                : undefined
            }
            backId={ids.back}
          />
        </>
      ) : null}

      {screen === 'form' && sectionId === 'boundary' ? (
        <>
          <BoundarySection
            value={boundaryDraft}
            locked={boundaryLocked}
            onChange={(next) => {
              setBoundaryDraft(next);
              setError(null);
            }}
          />
          <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={stickyActionsSx}>
            <Button id={ids.back} variant="outlined" onClick={backFromWorking}>
              Back
            </Button>
            <Button
              variant="outlined"
              disabled={saving || boundaryLocked}
              onClick={() => saveDraft('boundary', 'form')}
            >
              Save draft
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving}
              onClick={() => continueWorking()}
            >
              {primaryLabel}
            </Button>
          </Stack>
        </>
      ) : null}

      {screen === 'form' && sectionId === 'framework' ? (
        <>
          <FrameworkSection
            value={frameworkDraft}
            locked={frameworkLocked}
            onChange={(next) => {
              setFrameworkDraft(next);
              setError(null);
            }}
          />
          <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={stickyActionsSx}>
            <Button id={ids.back} variant="outlined" onClick={backFromWorking}>
              Back
            </Button>
            <Button
              variant="outlined"
              disabled={saving || frameworkLocked}
              onClick={() => saveDraft('framework', 'form')}
            >
              Save draft
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving}
              onClick={() => continueWorking()}
            >
              {primaryLabel}
            </Button>
          </Stack>
        </>
      ) : null}

      {(screen === 'tasks' || screen === 'form') && sectionId === 'discovery' ? (
        <>
          <DiscoverySection
            value={discoveryDraft}
            locked={discoveryLocked}
            researching={researching}
            researchingTaskId={researchingTaskId}
            researchStatus={researchStatus}
            refining={refining}
            finalizing={finalizing}
            selectedFramework={frameworkDraft.selectedFramework}
            onChange={(next) => {
              setDiscoveryDraft(next);
              setError(null);
            }}
            onRunResearchTask={(task) => {
              void runResearchTask(task);
            }}
            onRefine={() => {
              void runDiscoveryAction('refine');
            }}
            onFinalize={() => {
              void runDiscoveryAction('finalize');
            }}
            onAddFreeform={addFreeformIdea}
            onSelectStage={(stage) => {
              const nextDraft = { ...discoveryDraft, discoveryStage: stage };
              setDiscoveryDraft(nextDraft);
              setError(null);
              if (!discoveryLocked) {
                void persistDiscoveryDraft(nextDraft);
              }
            }}
          />
          <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={stickyActionsSx}>
            <Button id={ids.back} variant="outlined" onClick={backFromWorking}>
              Back
            </Button>
            <Button
              variant="outlined"
              disabled={saving || discoveryLocked || researching || refining || finalizing}
              onClick={() => saveDraft('discovery', 'tasks')}
            >
              Save draft
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving || researching || refining || finalizing}
              onClick={() => continueWorking()}
            >
              {primaryLabel}
            </Button>
          </Stack>
        </>
      ) : null}

      {(screen === 'diagnosis' || screen === 'form') && sectionId === 'triage' ? (
        <>
          <TriageSection
            value={triageDraft}
            locked={triageLocked}
            scoring={scoringTriage}
            onChange={(next) => {
              setTriageDraft(next);
              setError(null);
            }}
          />
          <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={stickyActionsSx}>
            <Button id={ids.back} variant="outlined" onClick={backFromWorking}>
              Back
            </Button>
            <Button
              variant="outlined"
              disabled={saving || triageLocked || scoringTriage}
              onClick={() => saveDraft('triage', 'diagnosis')}
            >
              Save draft
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving || scoringTriage}
              onClick={() => continueWorking()}
            >
              {primaryLabel}
            </Button>
          </Stack>
        </>
      ) : null}

      {screen === 'form' && sectionId === 'hypotheses' ? (
        <>
          <HypothesesForm
            value={hypothesesDraft}
            locked={hypothesesLocked}
            acvFloorUsd={boundaryDraft.opportunityGridSpec?.acvFloorUsd}
            onChange={(next) => {
              setHypothesesDraft(next);
              setError(null);
            }}
          />
          <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={stickyActionsSx}>
            <Button id={ids.back} variant="outlined" onClick={backFromWorking}>
              Back
            </Button>
            <Button
              variant="outlined"
              disabled={saving || hypothesesLocked}
              onClick={() => saveDraft('hypotheses', 'form')}
            >
              Save draft
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving}
              onClick={() => continueWorking()}
            >
              {primaryLabel}
            </Button>
          </Stack>
        </>
      ) : null}

      {screen === 'report' && sectionId === 'hypotheses' ? (
        <>
          <HypothesesReport
            value={hypothesesDraft}
            locked={hypothesesLocked}
            validationUnlocked={validationUnlocked}
            interviewTargetCount={interviewTargetCount}
            onChange={setHypothesesDraft}
          />
          <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={stickyActionsSx}>
            <Button
              id={ids.back}
              variant="outlined"
              onClick={() => {
                setScreen('form');
                setError(null);
              }}
            >
              Back
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={!validationUnlocked}
              onClick={() => router.push('/market-research')}
            >
              {primaryLabel}
            </Button>
          </Stack>
        </>
      ) : null}
    </Box>
  );
}
