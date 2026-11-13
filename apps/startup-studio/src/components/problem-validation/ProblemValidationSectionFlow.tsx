'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {
  problemValidationCopy,
  problemValidationExplainers,
  problemValidationIds,
  problemValidationSectionIds,
  problemValidationStepper,
  type ProblemValidationCmsSectionId,
} from '@/cms/problem-validation';
import { SectionExplainer } from '@/components/dashboard/SectionExplainer';
import { StageStepFooter } from '@/components/dashboard/StageStepFooter';
import {
  emptyBoardDraft,
  type BoardDraft,
  type FunnelMetrics,
  type ManualQualityChecklist,
  type MomTestEvidenceFields,
} from '@/lib/problem-validation/artifacts/board-schema';
import {
  emptyIcpDraft,
  type IcpDraft,
} from '@/lib/problem-validation/artifacts/icp-schema';
import {
  emptyPlaybookDraft,
  type PlaybookDraft,
} from '@/lib/problem-validation/artifacts/playbook-schema';
import {
  emptySynthesisDraft,
  synthesisDraftFromPhase4Payload,
  type ExitGateCriterion,
  type Phase4Master,
  type SynthesisDraft,
} from '@/lib/problem-validation/artifacts/phase4-master-schema';
import { DiscoveryPlaybookSection } from './DiscoveryPlaybookSection';
import { IcpPrioritizationSection } from './IcpPrioritizationSection';
import { JtbdSynthesisSection } from './JtbdSynthesisSection';
import { ValidationBoardSection } from './ValidationBoardSection';

export type ProblemValidationScreen = 'explainer' | 'form' | 'report';

type Props = {
  initialSectionId?: ProblemValidationCmsSectionId;
  initialScreen?: ProblemValidationScreen;
};

function isSectionId(value: string | undefined | null): value is ProblemValidationCmsSectionId {
  return Boolean(value && (problemValidationSectionIds as readonly string[]).includes(value));
}

function isScreen(value: string | undefined | null): value is ProblemValidationScreen {
  return value === 'explainer' || value === 'form' || value === 'report';
}

function landingScreenForSection(
  id: ProblemValidationCmsSectionId,
  locked: boolean,
): ProblemValidationScreen {
  if (!locked) return 'explainer';
  if (id === 'synthesis') return 'report';
  return 'form';
}

export function ProblemValidationSectionFlow({
  initialSectionId = 'icp',
  initialScreen = 'explainer',
}: Props) {
  const router = useRouter();
  const [sectionId, setSectionId] =
    React.useState<ProblemValidationCmsSectionId>(initialSectionId);
  const [screen, setScreen] = React.useState<ProblemValidationScreen>(initialScreen);

  const [icpDraft, setIcpDraft] = React.useState<IcpDraft>(emptyIcpDraft());
  const [icpLocked, setIcpLocked] = React.useState(false);
  const [playbookDraft, setPlaybookDraft] = React.useState<PlaybookDraft>(emptyPlaybookDraft());
  const [playbookLocked, setPlaybookLocked] = React.useState(false);
  const [boardDraft, setBoardDraft] = React.useState<BoardDraft>(emptyBoardDraft());
  const [boardLocked, setBoardLocked] = React.useState(false);
  const [synthesisDraft, setSynthesisDraft] =
    React.useState<SynthesisDraft>(emptySynthesisDraft());
  const [synthesisLocked, setSynthesisLocked] = React.useState(false);
  const [phase4Master, setPhase4Master] = React.useState<Phase4Master | null>(null);
  const [gatePreview, setGatePreview] = React.useState<ExitGateCriterion[] | undefined>();
  const [interviewFloor, setInterviewFloor] = React.useState<number | undefined>();

  const [error, setError] = React.useState<string | null>(null);
  const [loadingState, setLoadingState] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [generating, setGenerating] = React.useState(false);

  const sectionIndex = problemValidationStepper.sections.findIndex((s) => s.id === sectionId);
  const ids = problemValidationIds.section(sectionId);
  const explainer = problemValidationExplainers[sectionId];

  const lockedFor = React.useCallback(
    (id: ProblemValidationCmsSectionId) => {
      if (id === 'icp') return icpLocked;
      if (id === 'playbook') return playbookLocked;
      if (id === 'board') return boardLocked;
      return synthesisLocked;
    },
    [icpLocked, playbookLocked, boardLocked, synthesisLocked],
  );

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch('/api/problem-validation/state', {
          credentials: 'same-origin',
        });
        if (!response.ok) return;
        const data = (await response.json()) as {
          validation?: { currentStep?: string; currentScreen?: string };
          icp?: { draft?: IcpDraft; locked?: boolean };
          playbook?: { draft?: PlaybookDraft; locked?: boolean };
          board?: { draft?: BoardDraft; locked?: boolean };
          synthesis?: {
            draft?: SynthesisDraft;
            locked?: boolean;
            payload?: unknown;
          };
        };
        if (cancelled) return;

        if (data.icp?.draft) setIcpDraft({ ...emptyIcpDraft(), ...data.icp.draft });
        if (data.icp?.locked) setIcpLocked(true);
        if (data.playbook?.draft) {
          setPlaybookDraft({ ...emptyPlaybookDraft(), ...data.playbook.draft });
        }
        if (data.playbook?.locked) setPlaybookLocked(true);
        if (data.board?.draft) setBoardDraft({ ...emptyBoardDraft(), ...data.board.draft });
        if (data.board?.locked) setBoardLocked(true);
        if (data.synthesis?.draft) {
          setSynthesisDraft({ ...emptySynthesisDraft(), ...data.synthesis.draft });
        } else if (data.synthesis?.payload) {
          setSynthesisDraft(synthesisDraftFromPhase4Payload(data.synthesis.payload));
        }
        if (data.synthesis?.locked) {
          setSynthesisLocked(true);
          const payload = data.synthesis.payload as
            | { locked?: Phase4Master }
            | Phase4Master
            | null;
          const lockedMaster =
            payload &&
            typeof payload === 'object' &&
            'locked' in payload &&
            payload.locked &&
            typeof payload.locked === 'object'
              ? payload.locked
              : payload && typeof payload === 'object' && 'stageGateVerdict' in payload
                ? (payload as Phase4Master)
                : null;
          if (lockedMaster) setPhase4Master(lockedMaster);
        }

        const step = data.validation?.currentStep;
        const scr = data.validation?.currentScreen;
        if (isSectionId(step)) {
          setSectionId(step);
          setScreen(isScreen(scr) ? scr : landingScreenForSection(step, lockedFor(step)));
        } else if (data.icp?.locked && !data.playbook?.locked) {
          setSectionId('playbook');
          setScreen('explainer');
        } else if (data.playbook?.locked && !data.board?.locked) {
          setSectionId('board');
          setScreen('explainer');
        } else if (data.board?.locked) {
          setSectionId('synthesis');
          setScreen(data.synthesis?.locked ? 'report' : 'explainer');
        }
      } finally {
        if (!cancelled) setLoadingState(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hydrate once
  }, []);

  const canEnter = React.useCallback(
    (
      id: ProblemValidationCmsSectionId,
      locks?: { icp?: boolean; playbook?: boolean; board?: boolean },
    ) => {
      const icp = locks?.icp ?? icpLocked;
      const playbook = locks?.playbook ?? playbookLocked;
      const board = locks?.board ?? boardLocked;
      if (id === 'icp') return true;
      if (id === 'playbook') return icp;
      if (id === 'board') return playbook;
      return board;
    },
    [icpLocked, playbookLocked, boardLocked],
  );

  const goToSection = (
    id: ProblemValidationCmsSectionId,
    locks?: { icp?: boolean; playbook?: boolean; board?: boolean },
  ) => {
    if (!canEnter(id, locks)) {
      setError('Complete and lock the previous section first.');
      return;
    }
    setError(null);
    setSectionId(id);
    const sectionLocked =
      id === 'icp'
        ? (locks?.icp ?? icpLocked)
        : id === 'playbook'
          ? (locks?.playbook ?? playbookLocked)
          : id === 'board'
            ? (locks?.board ?? boardLocked)
            : synthesisLocked;
    setScreen(landingScreenForSection(id, sectionLocked));
  };

  const primaryLabel = React.useMemo(() => {
    if (screen === 'explainer') return problemValidationCopy.continueLabel;
    if (sectionId === 'icp') {
      return icpLocked
        ? problemValidationCopy.proceedToPlaybook
        : problemValidationCopy.lockIcpLabel;
    }
    if (sectionId === 'playbook') {
      return playbookLocked
        ? problemValidationCopy.proceedToBoard
        : problemValidationCopy.lockPlaybookLabel;
    }
    if (sectionId === 'board') {
      return boardLocked
        ? problemValidationCopy.proceedToSynthesis
        : problemValidationCopy.lockBoardLabel;
    }
    if (synthesisLocked) return problemValidationCopy.proceedToHypothesis;
    return problemValidationCopy.lockPhase4Label;
  }, [screen, sectionId, icpLocked, playbookLocked, boardLocked, synthesisLocked]);

  const generateIcpPersonas = async () => {
    setGenerating(true);
    setError(null);
    try {
      const response = await fetch('/api/problem-validation/steps/icp?step=personas', {
        method: 'GET',
        credentials: 'same-origin',
      });
      const data = (await response.json()) as {
        error?: string;
        draft?: IcpDraft;
        interviewFloor?: number;
        locked?: boolean;
      };
      if (!response.ok) {
        setError(data.error || 'Could not generate ICP personas');
        return;
      }
      if (data.locked) {
        setIcpLocked(true);
        return;
      }
      if (data.draft) setIcpDraft({ ...emptyIcpDraft(), ...data.draft });
      if (typeof data.interviewFloor === 'number') setInterviewFloor(data.interviewFloor);
    } finally {
      setGenerating(false);
    }
  };

  const generateIcpHypotheses = async () => {
    setGenerating(true);
    setError(null);
    try {
      // Persist ranking/quotas before hypothesis generation
      await fetch('/api/problem-validation/steps/icp', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft: icpDraft, screen: 'form' }),
      });
      const response = await fetch('/api/problem-validation/steps/icp?step=hypotheses', {
        method: 'GET',
        credentials: 'same-origin',
      });
      const data = (await response.json()) as {
        error?: string;
        draft?: IcpDraft;
        interviewFloor?: number;
      };
      if (!response.ok) {
        setError(data.error || 'Could not generate ICP hypotheses');
        return;
      }
      if (data.draft) setIcpDraft({ ...emptyIcpDraft(), ...data.draft });
      if (typeof data.interviewFloor === 'number') setInterviewFloor(data.interviewFloor);
    } finally {
      setGenerating(false);
    }
  };

  const saveIcpDraft = async () => {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/problem-validation/steps/icp', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft: icpDraft, screen: 'form' }),
      });
      const data = (await response.json()) as { error?: string; draft?: IcpDraft };
      if (!response.ok) {
        setError(data.error || 'Could not save ICP draft');
        return;
      }
      if (data.draft) setIcpDraft({ ...emptyIcpDraft(), ...data.draft });
    } finally {
      setSaving(false);
    }
  };

  const lockIcp = async () => {
    if (icpLocked) {
      goToSection('playbook');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/problem-validation/steps/icp', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft: icpDraft }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || 'Could not lock ICP prioritization');
        return;
      }
      setIcpLocked(true);
      // Pass fresh lock — React state from setIcpLocked is not visible yet.
      goToSection('playbook', { icp: true });
    } finally {
      setSaving(false);
    }
  };

  const generatePlaybookOutreach = async () => {
    setGenerating(true);
    setError(null);
    try {
      const response = await fetch('/api/problem-validation/steps/playbook?step=outreach', {
        method: 'GET',
        credentials: 'same-origin',
      });
      const data = (await response.json()) as {
        error?: string;
        draft?: PlaybookDraft;
        locked?: boolean;
      };
      if (!response.ok) {
        setError(data.error || 'Could not generate outreach plans');
        return;
      }
      if (data.locked) {
        setPlaybookLocked(true);
        return;
      }
      if (data.draft) setPlaybookDraft({ ...emptyPlaybookDraft(), ...data.draft });
    } finally {
      setGenerating(false);
    }
  };

  const generatePlaybookMomTest = async () => {
    setGenerating(true);
    setError(null);
    try {
      await fetch('/api/problem-validation/steps/playbook', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft: playbookDraft, screen: 'form' }),
      });
      const response = await fetch('/api/problem-validation/steps/playbook?step=mom_test', {
        method: 'GET',
        credentials: 'same-origin',
      });
      const data = (await response.json()) as {
        error?: string;
        draft?: PlaybookDraft;
      };
      if (!response.ok) {
        setError(data.error || 'Could not generate Mom Test scripts');
        return;
      }
      if (data.draft) setPlaybookDraft({ ...emptyPlaybookDraft(), ...data.draft });
    } finally {
      setGenerating(false);
    }
  };

  const savePlaybookDraft = async () => {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/problem-validation/steps/playbook', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft: playbookDraft, screen: 'form' }),
      });
      const data = (await response.json()) as { error?: string; draft?: PlaybookDraft };
      if (!response.ok) {
        setError(data.error || 'Could not save playbook draft');
        return;
      }
      if (data.draft) setPlaybookDraft({ ...emptyPlaybookDraft(), ...data.draft });
    } finally {
      setSaving(false);
    }
  };

  const lockPlaybook = async () => {
    if (playbookLocked) {
      goToSection('board');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/problem-validation/steps/playbook', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft: playbookDraft }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || 'Could not lock discovery playbook');
        return;
      }
      setPlaybookLocked(true);
      goToSection('board', { icp: true, playbook: true });
    } finally {
      setSaving(false);
    }
  };

  const initBoard = async () => {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/problem-validation/steps/board', {
        method: 'GET',
        credentials: 'same-origin',
      });
      const data = (await response.json()) as {
        error?: string;
        draft?: BoardDraft;
        locked?: boolean;
      };
      if (!response.ok) {
        setError(data.error || 'Could not open Validation Board');
        return;
      }
      if (data.draft) setBoardDraft({ ...emptyBoardDraft(), ...data.draft });
      if (data.locked) setBoardLocked(true);
    } finally {
      setSaving(false);
    }
  };

  const saveBoard = async () => {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/problem-validation/steps/board', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft: boardDraft }),
      });
      const data = (await response.json()) as { error?: string; draft?: BoardDraft };
      if (!response.ok) {
        setError(data.error || 'Could not save Validation Board');
        return;
      }
      if (data.draft) setBoardDraft({ ...emptyBoardDraft(), ...data.draft });
    } finally {
      setSaving(false);
    }
  };

  const lockBoard = async () => {
    if (boardLocked) {
      goToSection('synthesis');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/problem-validation/steps/board', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft: boardDraft }),
      });
      const data = (await response.json()) as { error?: string; locked?: BoardDraft };
      if (!response.ok) {
        setError(data.error || 'Could not lock Validation Board');
        return;
      }
      if (data.locked) setBoardDraft({ ...emptyBoardDraft(), ...data.locked });
      setBoardLocked(true);
      goToSection('synthesis', { icp: true, playbook: true, board: true });
    } finally {
      setSaving(false);
    }
  };

  const extractInterview = async (interviewId: string) => {
    setError(null);
    await saveBoard();
    const response = await fetch('/api/problem-validation/steps/board/extract', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ interviewId }),
    });
    const data = (await response.json()) as { error?: string; draft?: BoardDraft };
    if (!response.ok) {
      setError(data.error || 'Extract failed');
      return;
    }
    if (data.draft) setBoardDraft({ ...emptyBoardDraft(), ...data.draft });
  };

  const confirmEvidence = async (input: {
    interviewId: string;
    evidence: MomTestEvidenceFields;
    qualityChecklist: ManualQualityChecklist;
  }) => {
    setError(null);
    const response = await fetch('/api/problem-validation/steps/board/extract', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = (await response.json()) as { error?: string; draft?: BoardDraft };
    if (!response.ok) {
      setError(data.error || 'Could not confirm evidence');
      return;
    }
    if (data.draft) setBoardDraft({ ...emptyBoardDraft(), ...data.draft });
  };

  const reallocate = async (experimentId: FunnelMetrics['experimentId']) => {
    setError(null);
    await saveBoard();
    const response = await fetch('/api/problem-validation/steps/board/reallocate', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ experimentId }),
    });
    const data = (await response.json()) as { error?: string; draft?: BoardDraft };
    if (!response.ok) {
      setError(data.error || 'Reallocation failed');
      return;
    }
    if (data.draft) setBoardDraft({ ...emptyBoardDraft(), ...data.draft });
  };

  const uploadSource = async (interviewId: string, file: File) => {
    setError(null);
    const body = new FormData();
    body.append('file', file);
    body.append('purpose', 'interview_source');
    const response = await fetch('/api/problem-validation/uploads', {
      method: 'POST',
      credentials: 'same-origin',
      body,
    });
    const data = (await response.json()) as {
      error?: string;
      upload?: {
        id: string;
        extractedPlainText?: string | null;
        parseError?: string | null;
        suggestPaste?: boolean;
      };
    };
    if (!response.ok || !data.upload) {
      setError(data.error || 'Upload failed');
      return;
    }
    if (data.upload.suggestPaste && data.upload.parseError) {
      setError(data.upload.parseError);
    }
    setBoardDraft((prev) => ({
      ...prev,
      interviews: prev.interviews.map((row) => {
        if (row.id !== interviewId) return row;
        return {
          ...row,
          source: {
            ...row.source,
            uploadIds: [...(row.source.uploadIds || []), data.upload!.id],
            extractedPlainText:
              data.upload!.extractedPlainText || row.source.extractedPlainText,
            sourceKind: (row.source.pastedText || '').trim() ? 'paste_and_file' : 'file',
          },
        };
      }),
    }));
  };

  const onPrimary = () => {
    setError(null);
    if (screen === 'explainer') {
      setScreen(sectionId === 'synthesis' && synthesisLocked ? 'report' : 'form');
      if (sectionId === 'icp' && !icpDraft.candidates.length && !icpLocked) {
        void generateIcpPersonas();
      }
      if (sectionId === 'playbook' && !playbookDraft.experiments.length && !playbookLocked) {
        void generatePlaybookOutreach();
      }
      if (sectionId === 'board' && !boardDraft.funnelByExperiment.length) {
        void initBoard();
      }
      if (
        sectionId === 'synthesis' &&
        !synthesisDraft.universalFrictionPoints.length &&
        !synthesisLocked
      ) {
        void generateSynthesis();
      }
      return;
    }
    if (sectionId === 'icp') {
      void lockIcp();
      return;
    }
    if (sectionId === 'playbook') {
      void lockPlaybook();
      return;
    }
    if (sectionId === 'board') {
      void lockBoard();
      return;
    }
    if (sectionId === 'synthesis') {
      if (synthesisLocked) {
        router.push('/hypothesis');
        return;
      }
      void lockSynthesis();
    }
  };

  async function generateSynthesis() {
    setGenerating(true);
    setError(null);
    try {
      const response = await fetch('/api/problem-validation/steps/synthesis', {
        method: 'GET',
        credentials: 'same-origin',
      });
      const data = (await response.json()) as {
        error?: string;
        draft?: SynthesisDraft;
        gatePreview?: { passed?: boolean; criteria?: ExitGateCriterion[] };
      };
      if (!response.ok) {
        setError(data.error || 'Could not generate JTBD draft');
        return;
      }
      if (data.draft) setSynthesisDraft({ ...emptySynthesisDraft(), ...data.draft });
      setGatePreview(data.gatePreview?.criteria);
    } finally {
      setGenerating(false);
    }
  }

  async function saveSynthesis() {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/problem-validation/steps/synthesis', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft: synthesisDraft }),
      });
      const data = (await response.json()) as { error?: string; draft?: SynthesisDraft };
      if (!response.ok) {
        setError(data.error || 'Could not save synthesis draft');
        return;
      }
      if (data.draft) setSynthesisDraft({ ...emptySynthesisDraft(), ...data.draft });
    } finally {
      setSaving(false);
    }
  }

  async function lockSynthesis() {
    if (synthesisLocked) {
      router.push('/hypothesis');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/problem-validation/steps/synthesis', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft: synthesisDraft }),
      });
      const raw = await response.text();
      let data: {
        error?: string;
        criteria?: ExitGateCriterion[];
        locked?: Phase4Master;
      } = {};
      if (raw.trim()) {
        try {
          data = JSON.parse(raw) as typeof data;
        } catch {
          setError(
            response.ok
              ? 'Unexpected response while locking Phase 4'
              : `Lock failed (${response.status}). Retry in a moment — the database may be busy.`,
          );
          return;
        }
      } else if (!response.ok) {
        setError(
          `Lock failed (${response.status}). Retry in a moment — the database may be busy.`,
        );
        return;
      }
      if (!response.ok) {
        if (data.criteria) setGatePreview(data.criteria);
        setError(data.error || 'Exit gate not passed');
        return;
      }
      if (data.locked) {
        setPhase4Master(data.locked);
        setSynthesisLocked(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not lock Phase 4');
    } finally {
      setSaving(false);
    }
  }

  if (loadingState) {
    return (
      <Box id={problemValidationIds.page} sx={{ p: 2 }}>
        <Typography color="text.secondary">Loading Problem Validation…</Typography>
      </Box>
    );
  }

  return (
    <Box
      id={problemValidationIds.page}
      sx={{ maxWidth: 880, mx: 'auto', px: { xs: 2, md: 0 }, pb: 8 }}
    >
      <Stack spacing={1} sx={{ mb: 2 }}>
        <Typography variant="h4" fontWeight={800}>
          {problemValidationStepper.title}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {problemValidationStepper.description}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Problem Validation · Section {sectionIndex + 1} of{' '}
          {problemValidationStepper.sections.length}
        </Typography>
      </Stack>

      <Stack
        id={problemValidationIds.stepper.root}
        direction="row"
        spacing={1}
        useFlexGap
        flexWrap="wrap"
        sx={{ mb: 3 }}
      >
        {problemValidationStepper.sections.map((step, index) => {
          const done = lockedFor(step.id as ProblemValidationCmsSectionId);
          const active = step.id === sectionId;
          return (
            <Button
              key={step.id}
              id={problemValidationIds.stepper.step(step.id)}
              size="small"
              variant={active ? 'contained' : 'outlined'}
              color={done ? 'success' : 'primary'}
              onClick={() => goToSection(step.id as ProblemValidationCmsSectionId)}
            >
              {index + 1}. {step.label}
            </Button>
          );
        })}
      </Stack>

      {error ? (
        <Alert id={ids.error} severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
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
            pitfalls={explainer.pitfalls}
            successMetric={explainer.successMetric}
            visual={{
              type: explainer.visual.type,
              id: ids.visual,
              ariaLabel: explainer.visual.ariaLabel,
              caption: explainer.visual.caption,
              steps: explainer.visual.steps,
              rules: explainer.visual.rules,
              quadrants: explainer.visual.quadrants,
              xLabel: explainer.visual.xLabel,
              yLabel: explainer.visual.yLabel,
              highlightQuadrantId: explainer.visual.highlightQuadrantId,
            }}
          />
          <StageStepFooter
            backId={ids.back}
            primaryId={ids.continue}
            primaryLabel={primaryLabel}
            onPrimary={() => onPrimary()}
            onBack={
              sectionIndex > 0
                ? () => {
                    const prev = problemValidationStepper.sections[sectionIndex - 1];
                    if (prev) goToSection(prev.id as ProblemValidationCmsSectionId);
                  }
                : undefined
            }
          />
        </>
      ) : null}

      {screen === 'form' && sectionId === 'icp' ? (
        <IcpPrioritizationSection
          value={icpDraft}
          locked={icpLocked}
          interviewFloor={interviewFloor}
          saving={saving}
          generating={generating}
          onChange={setIcpDraft}
          onGeneratePersonas={() => void generateIcpPersonas()}
          onGenerateHypotheses={() => void generateIcpHypotheses()}
          onSave={() => void saveIcpDraft()}
          onLock={() => void lockIcp()}
          onBack={() => setScreen('explainer')}
        />
      ) : null}

      {screen === 'form' && sectionId === 'playbook' ? (
        <DiscoveryPlaybookSection
          value={playbookDraft}
          locked={playbookLocked}
          saving={saving}
          generating={generating}
          onChange={setPlaybookDraft}
          onGenerateOutreach={() => void generatePlaybookOutreach()}
          onGenerateMomTest={() => void generatePlaybookMomTest()}
          onSave={() => void savePlaybookDraft()}
          onLock={() => void lockPlaybook()}
          onBack={() => setScreen('explainer')}
        />
      ) : null}

      {screen === 'form' && sectionId === 'board' ? (
        <ValidationBoardSection
          value={boardDraft}
          locked={boardLocked}
          saving={saving}
          generating={generating}
          onChange={setBoardDraft}
          onSave={() => void saveBoard()}
          onLock={() => void lockBoard()}
          onInit={() => void initBoard()}
          onExtract={extractInterview}
          onConfirmEvidence={confirmEvidence}
          onReallocate={reallocate}
          onUploadSource={uploadSource}
          onBack={() => setScreen('explainer')}
        />
      ) : null}

      {(screen === 'form' || screen === 'report') && sectionId === 'synthesis' ? (
        <>
          {phase4Master ? (
            <Alert severity="success" sx={{ mb: 2 }}>
              Phase 4 locked. Hypothesis is unlocked.
            </Alert>
          ) : null}
          <JtbdSynthesisSection
            value={synthesisDraft}
            locked={synthesisLocked}
            saving={saving}
            generating={generating}
            gatePreview={gatePreview}
            onChange={setSynthesisDraft}
            onGenerate={() => void generateSynthesis()}
            onSave={() => void saveSynthesis()}
            onLock={() => void lockSynthesis()}
            onBack={() => setScreen('explainer')}
            onProceedHypothesis={() => router.push('/hypothesis')}
          />
        </>
      ) : null}
    </Box>
  );
}
