'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { dashboardIds } from '@/cms/dashboard';
import {
  founderFitExplainers,
  founderFitIds,
  capabilityFormCopy,
  capabilityFormPages,
  fmfFormCopy,
  fmfFormPages,
  founderFitStepper,
  mindsetArchetypeLabels,
  mindsetFormCopy,
  profileFormCopy,
  profileFormPages,
  profileWelcomeCopy,
  type CapabilityFormPageId,
  type FmfFormPageId,
  type FounderFitSectionId,
  type ProfileFormPageId,
} from '@/cms/founder-fit';
import { SectionExplainer } from './SectionExplainer';
import { StageStepFooter } from './StageStepFooter';
import { CapabilityDiagnosis } from '@/components/founder-fit/CapabilityDiagnosis';
import { CapabilityPassionForm } from '@/components/founder-fit/CapabilityPassionForm';
import { FmfDiagnosis } from '@/components/founder-fit/FmfDiagnosis';
import { FmfSynthesisForm } from '@/components/founder-fit/FmfSynthesisForm';
import { FmfSynthesisReport } from '@/components/founder-fit/FmfSynthesisReport';
import { MindsetArchetypeForm } from '@/components/founder-fit/MindsetArchetypeForm';
import { MindsetArchetypeReport } from '@/components/founder-fit/MindsetArchetypeReport';
import { MindsetDiagnosis } from '@/components/founder-fit/MindsetDiagnosis';
import { ProfileAmbitionForm } from '@/components/founder-fit/ProfileAmbitionForm';
import { ProfileDiagnosis } from '@/components/founder-fit/ProfileDiagnosis';
import {
  emptyStage1Draft,
  isProfileFormPageId,
  PROFILE_FORM_PAGE_IDS,
  stage1ProfileCompleteSchema,
  validateProfileFormPage,
  type Stage1ProfileDraft,
} from '@/lib/founder-fit/artifacts/stage1-schema';
import {
  coerceStage2Draft,
  emptyStage2Draft,
  stage2MindsetCompleteSchema,
  type Stage2MindsetComplete,
  type Stage2MindsetDraft,
} from '@/lib/founder-fit/artifacts/stage2-schema';
import {
  CAPABILITY_FORM_PAGE_IDS,
  emptyStage3Draft,
  isCapabilityFormPageId,
  stage3CapabilityCompleteSchema,
  validateCapabilityFormPage,
  type Stage3CapabilityDraft,
} from '@/lib/founder-fit/artifacts/stage3-schema';
import {
  coerceStage4Draft,
  emptyStage4Draft,
  FMF_FORM_PAGE_IDS,
  isFmfFormPageId,
  stage4FmfCompleteSchema,
  validateFmfFormPage,
  type Stage4FmfDraft,
} from '@/lib/founder-fit/artifacts/stage4-schema';
import { probesFromStage1Draft } from '@/lib/founder-fit/probes/from-stage1';
import type { GeneratedProbe } from '@/lib/founder-fit/probes/rule-engine';
import { scoreArchetype } from '@/lib/founder-fit/scoring/archetype';
import { scoreCompetencies } from '@/lib/founder-fit/scoring/competency';
import { buildPhase1Master } from '@/lib/founder-fit/scoring/phase1-master';

export type SectionScreen = 'explainer' | 'form' | 'diagnosis' | 'report';

type Props = {
  initialSectionId?: FounderFitSectionId;
  initialScreen?: SectionScreen;
};

type SaveDraftOptions = {
  /** When false, back/nav saves do not disable Continue. Default true. */
  trackSaving?: boolean;
};

export function SectionFlow({
  initialSectionId = 'profile',
  initialScreen = 'explainer',
}: Props) {
  const [sectionId, setSectionId] = React.useState<FounderFitSectionId>(initialSectionId);
  const [screen, setScreen] = React.useState<SectionScreen>(initialScreen);
  const [profilePage, setProfilePage] = React.useState<ProfileFormPageId>('ingestion');
  const [profileDraft, setProfileDraft] = React.useState<Stage1ProfileDraft>(emptyStage1Draft());
  const [profileLocked, setProfileLocked] = React.useState(false);
  const profilePageIndex = PROFILE_FORM_PAGE_IDS.indexOf(profilePage);
  const [mindsetDraft, setMindsetDraft] = React.useState<Stage2MindsetDraft>(emptyStage2Draft());
  const [mindsetLocked, setMindsetLocked] = React.useState(false);
  const [capabilityPage, setCapabilityPage] =
    React.useState<CapabilityFormPageId>('self_eval');
  const [capabilityDraft, setCapabilityDraft] =
    React.useState<Stage3CapabilityDraft>(emptyStage3Draft());
  const [capabilityLocked, setCapabilityLocked] = React.useState(false);
  const capabilityPageIndex = CAPABILITY_FORM_PAGE_IDS.indexOf(capabilityPage);
  const [fmfPage, setFmfPage] = React.useState<FmfFormPageId>('industry');
  const [fmfDraft, setFmfDraft] = React.useState<Stage4FmfDraft>(emptyStage4Draft());
  const [phase1Locked, setPhase1Locked] = React.useState(false);
  const fmfPageIndex = FMF_FORM_PAGE_IDS.indexOf(fmfPage);
  const [ideationUnlocked, setIdeationUnlocked] = React.useState(false);
  const [probes, setProbes] = React.useState<GeneratedProbe[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [loadingState, setLoadingState] = React.useState(true);

  const sectionIndex = founderFitStepper.sections.findIndex((s) => s.id === sectionId);
  const ids = founderFitIds.section(sectionId);
  const explainer = founderFitExplainers[sectionId];

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch('/api/founder-fit/state', { credentials: 'same-origin' });
        if (!response.ok) return;
        const data = (await response.json()) as {
          founderFit?: { currentStep?: string; currentScreen?: string };
          stage1?: { draft?: Stage1ProfileDraft; locked?: boolean };
          stage2?: {
            draft?: Stage2MindsetDraft;
            locked?: boolean;
            probes?: GeneratedProbe[];
          };
          stage3?: { draft?: Stage3CapabilityDraft; locked?: boolean };
          stage4?: {
            draft?: Stage4FmfDraft;
            locked?: boolean;
            unlockIdeation?: boolean;
          };
        };
        if (cancelled) return;
        if (data.stage1?.draft) {
          setProfileDraft({ ...emptyStage1Draft(), ...data.stage1.draft });
        }
        if (data.stage1?.locked) setProfileLocked(true);
        if (data.stage2?.draft) {
          setMindsetDraft({ ...emptyStage2Draft(), ...data.stage2.draft });
        }
        if (data.stage2?.locked) setMindsetLocked(true);
        if (data.stage3?.draft) {
          setCapabilityDraft({ ...emptyStage3Draft(), ...data.stage3.draft });
        }
        if (data.stage3?.locked) setCapabilityLocked(true);
        if (data.stage4?.draft) {
          setFmfDraft({ ...emptyStage4Draft(), ...data.stage4.draft });
        }
        if (data.stage4?.locked) setPhase1Locked(true);
        if (data.stage4?.unlockIdeation) setIdeationUnlocked(true);
        if (data.stage2?.probes?.length) {
          setProbes(data.stage2.probes);
        } else if (data.stage1?.draft) {
          setProbes(probesFromStage1Draft({ ...emptyStage1Draft(), ...data.stage1.draft }));
        }
        const step = data.founderFit?.currentStep;
        const nextScreen = data.founderFit?.currentScreen;
        if (step && founderFitStepper.sections.some((s) => s.id === step)) {
          setSectionId(step as FounderFitSectionId);
        }
        if (isProfileFormPageId(nextScreen)) {
          setSectionId('profile');
          setScreen('form');
          setProfilePage(nextScreen);
        } else if (isCapabilityFormPageId(nextScreen)) {
          setSectionId('capability');
          setScreen('form');
          setCapabilityPage(nextScreen);
        } else if (isFmfFormPageId(nextScreen)) {
          setSectionId('fmf');
          setScreen('form');
          setFmfPage(nextScreen);
        } else if (
          nextScreen === 'explainer' ||
          nextScreen === 'form' ||
          nextScreen === 'diagnosis' ||
          nextScreen === 'report'
        ) {
          setScreen(nextScreen);
          if (nextScreen === 'form') {
            if (step === 'capability') setCapabilityPage('self_eval');
            else if (step === 'fmf') setFmfPage('industry');
            else setProfilePage('ingestion');
          }
        }
      } finally {
        if (!cancelled) setLoadingState(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    if (profileLocked && probes.length === 0) {
      setProbes(probesFromStage1Draft(profileDraft));
    }
  }, [profileLocked, profileDraft, probes.length]);

  const skipScrollOnHydrate = React.useRef(true);
  React.useEffect(() => {
    if (loadingState) return;
    if (skipScrollOnHydrate.current) {
      skipScrollOnHydrate.current = false;
      return;
    }
    // Continue / Back / stepper page changes should start at the top of the new view.
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [sectionId, screen, profilePage, capabilityPage, fmfPage, loadingState]);

  const goNextSection = () => {
    const next = founderFitStepper.sections[sectionIndex + 1];
    if (!next) return;
    setSectionId(next.id as FounderFitSectionId);
    setScreen('explainer');
    setError(null);
  };

  const sectionComplete = (id: string) => {
    if (id === 'profile') return profileLocked;
    if (id === 'mindset') return mindsetLocked;
    if (id === 'capability') return capabilityLocked;
    if (id === 'fmf') return phase1Locked;
    return false;
  };

  const canVisitSection = (targetIndex: number) => {
    if (targetIndex <= sectionIndex) return true;
    return founderFitStepper.sections
      .slice(0, targetIndex)
      .every((section) => sectionComplete(section.id));
  };

  const landingScreenForSection = (id: FounderFitSectionId): SectionScreen => {
    if (id === 'profile') return profileLocked ? 'diagnosis' : 'explainer';
    if (id === 'mindset') return mindsetLocked ? 'report' : 'explainer';
    if (id === 'capability') return capabilityLocked ? 'diagnosis' : 'explainer';
    if (id === 'fmf') return phase1Locked ? 'report' : 'explainer';
    return 'explainer';
  };

  function goToSection(targetId: FounderFitSectionId) {
    const targetIndex = founderFitStepper.sections.findIndex((s) => s.id === targetId);
    if (targetIndex < 0 || !canVisitSection(targetIndex)) return;
    setSectionId(targetId);
    setScreen(landingScreenForSection(targetId));
    setError(null);
  }

  async function saveProfileDraft(
    nextScreen: string = screen === 'form' ? profilePage : screen,
    options: SaveDraftOptions = {},
  ) {
    const trackSaving = options.trackSaving !== false;
    if (trackSaving) setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/founder-fit/steps/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ draft: profileDraft, screen: nextScreen }),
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

  async function continueProfilePage() {
    const pageError = validateProfileFormPage(profilePage, profileDraft);
    if (pageError) {
      setError(pageError);
      return;
    }

    const nextPage = PROFILE_FORM_PAGE_IDS[profilePageIndex + 1];
    if (nextPage) {
      const saved = await saveProfileDraft(nextPage);
      if (!saved) return;
      setProfilePage(nextPage);
      setError(null);
      return;
    }

    const parsed = stage1ProfileCompleteSchema.safeParse(profileDraft);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please complete all required fields.');
      return;
    }
    const saved = await saveProfileDraft('diagnosis');
    if (!saved) return;
    setScreen('diagnosis');
  }

  function backProfilePage() {
    setError(null);
    if (profilePageIndex > 0) {
      const prev = PROFILE_FORM_PAGE_IDS[profilePageIndex - 1];
      setProfilePage(prev);
      void saveProfileDraft(prev, { trackSaving: false });
      return;
    }
    setScreen('explainer');
  }

  async function lockProfile() {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/founder-fit/steps/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ draft: profileDraft }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        details?: { formErrors?: string[]; fieldErrors?: Record<string, string[]> };
      } | null;
      if (!response.ok) {
        const fieldMsg = data?.details?.fieldErrors
          ? Object.values(data.details.fieldErrors).flat()[0]
          : null;
        setError(fieldMsg || data?.error || 'Could not lock Stage 1');
        return;
      }
      setProfileLocked(true);
      setProbes(probesFromStage1Draft(profileDraft));
      goNextSection();
    } catch {
      setError('Network error while locking Stage 1');
    } finally {
      setSaving(false);
    }
  }

  async function saveMindsetDraft(
    nextScreen: SectionScreen = screen,
    options: SaveDraftOptions = {},
  ) {
    const trackSaving = options.trackSaving !== false;
    if (trackSaving) setSaving(true);
    setError(null);
    try {
      const draft = {
        ...mindsetDraft,
        selectedProbeIds: probes.map((p) => p.id),
      };
      const response = await fetch('/api/founder-fit/steps/mindset', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ draft, screen: nextScreen }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error || 'Could not save mindset draft');
        return false;
      }
      setMindsetDraft(draft);
      return true;
    } catch {
      setError('Network error while saving mindset draft');
      return false;
    } finally {
      if (trackSaving) setSaving(false);
    }
  }

  async function continueMindsetToDiagnosis() {
    const draft = {
      ...mindsetDraft,
      selectedProbeIds: probes.map((p) => p.id),
    };
    const parsed = stage2MindsetCompleteSchema.safeParse(draft);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Complete all anchors and probes.');
      return;
    }
    setMindsetDraft(draft);
    const saved = await saveMindsetDraft('diagnosis');
    if (!saved) return;
    setScreen('diagnosis');
  }

  async function lockMindset() {
    if (!mindsetDraft.acknowledged) {
      setError('Acknowledge the guardrails before locking Stage 2.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const draft = {
        ...mindsetDraft,
        selectedProbeIds: probes.map((p) => p.id),
      };
      const response = await fetch('/api/founder-fit/steps/mindset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ draft }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        details?: { formErrors?: string[]; fieldErrors?: Record<string, string[]> };
      } | null;
      if (!response.ok) {
        const fieldMsg = data?.details?.fieldErrors
          ? Object.values(data.details.fieldErrors).flat()[0]
          : null;
        setError(fieldMsg || data?.error || 'Could not lock Stage 2');
        return;
      }
      setMindsetLocked(true);
      goNextSection();
    } catch {
      setError('Network error while locking Stage 2');
    } finally {
      setSaving(false);
    }
  }

  const mindsetScore = React.useMemo(() => {
    const draft = {
      ...mindsetDraft,
      selectedProbeIds: probes.map((p) => p.id),
    };
    const parsed = stage2MindsetCompleteSchema.safeParse(draft);
    if (!parsed.success) return null;
    return scoreArchetype(parsed.data);
  }, [mindsetDraft, probes]);

  async function saveCapabilityDraft(
    nextScreen: string = screen === 'form' ? capabilityPage : screen,
    options: SaveDraftOptions = {},
  ) {
    const trackSaving = options.trackSaving !== false;
    if (trackSaving) setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/founder-fit/steps/capability', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ draft: capabilityDraft, screen: nextScreen }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error || 'Could not save capability draft');
        return false;
      }
      return true;
    } catch {
      setError('Network error while saving capability draft');
      return false;
    } finally {
      if (trackSaving) setSaving(false);
    }
  }

  async function continueCapabilityPage() {
    const pageError = validateCapabilityFormPage(capabilityPage, capabilityDraft);
    if (pageError) {
      setError(pageError);
      return;
    }

    const nextPage = CAPABILITY_FORM_PAGE_IDS[capabilityPageIndex + 1];
    if (nextPage) {
      const saved = await saveCapabilityDraft(nextPage);
      if (!saved) return;
      setCapabilityPage(nextPage);
      setError(null);
      return;
    }

    const parsed = stage3CapabilityCompleteSchema.safeParse(capabilityDraft);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Complete all self-evals and Ikigai fields.');
      return;
    }
    const saved = await saveCapabilityDraft('diagnosis');
    if (!saved) return;
    setScreen('diagnosis');
  }

  function backCapabilityPage() {
    setError(null);
    if (capabilityPageIndex > 0) {
      const prev = CAPABILITY_FORM_PAGE_IDS[capabilityPageIndex - 1];
      setCapabilityPage(prev);
      void saveCapabilityDraft(prev, { trackSaving: false });
      return;
    }
    setScreen('explainer');
  }

  async function lockCapability() {
    if (!capabilityDraft.acknowledged) {
      setError('Acknowledge the capability report before locking Stage 3.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/founder-fit/steps/capability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ draft: capabilityDraft }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        details?: { formErrors?: string[]; fieldErrors?: Record<string, string[]> };
      } | null;
      if (!response.ok) {
        const fieldMsg = data?.details?.fieldErrors
          ? Object.values(data.details.fieldErrors).flat()[0]
          : null;
        setError(fieldMsg || data?.error || 'Could not lock Stage 3');
        return;
      }
      setCapabilityLocked(true);
      goNextSection();
    } catch {
      setError('Network error while locking Stage 3');
    } finally {
      setSaving(false);
    }
  }

  const capabilityScore = React.useMemo(() => {
    const parsed = stage3CapabilityCompleteSchema.safeParse(capabilityDraft);
    if (!parsed.success) return null;
    return scoreCompetencies({ draft: parsed.data, stage1: profileDraft });
  }, [capabilityDraft, profileDraft]);

  async function saveFmfDraft(
    nextScreen: string = screen === 'form' ? fmfPage : screen,
    options: SaveDraftOptions = {},
  ) {
    const trackSaving = options.trackSaving !== false;
    if (trackSaving) setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/founder-fit/steps/fmf', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ draft: fmfDraft, screen: nextScreen }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error || 'Could not save FMF draft');
        return false;
      }
      return true;
    } catch {
      setError('Network error while saving FMF draft');
      return false;
    } finally {
      if (trackSaving) setSaving(false);
    }
  }

  async function continueFmfPage() {
    const pageError = validateFmfFormPage(fmfPage, fmfDraft);
    if (pageError) {
      setError(pageError);
      return;
    }

    const nextPage = FMF_FORM_PAGE_IDS[fmfPageIndex + 1];
    if (nextPage) {
      const saved = await saveFmfDraft(nextPage);
      if (!saved) return;
      setFmfPage(nextPage);
      setError(null);
      return;
    }

    const parsed = stage4FmfCompleteSchema.safeParse(fmfDraft);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Complete all three domain anchors.');
      return;
    }
    const saved = await saveFmfDraft('diagnosis');
    if (!saved) return;
    setScreen('diagnosis');
  }

  function backFmfPage() {
    setError(null);
    if (fmfPageIndex > 0) {
      const prev = FMF_FORM_PAGE_IDS[fmfPageIndex - 1];
      setFmfPage(prev);
      void saveFmfDraft(prev, { trackSaving: false });
      return;
    }
    setScreen('explainer');
  }

  async function continueMindsetFromDiagnosis() {
    const saved = await saveMindsetDraft('report');
    if (!saved) return;
    setScreen('report');
  }

  async function continueFmfFromDiagnosis() {
    const saved = await saveFmfDraft('report');
    if (!saved) return;
    setScreen('report');
  }

  async function lockPhase1() {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/founder-fit/steps/fmf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ draft: fmfDraft }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        unlockIdeation?: boolean;
        master?: { gate?: string };
        details?: { formErrors?: string[]; fieldErrors?: Record<string, string[]> };
      } | null;
      if (!response.ok) {
        const fieldMsg = data?.details?.fieldErrors
          ? Object.values(data.details.fieldErrors).flat()[0]
          : null;
        setError(fieldMsg || data?.error || 'Could not lock Phase 1');
        return;
      }
      setPhase1Locked(true);
      setIdeationUnlocked(Boolean(data?.unlockIdeation));
      if (!data?.unlockIdeation) {
        setError(null);
      }
    } catch {
      setError('Network error while locking Phase 1');
    } finally {
      setSaving(false);
    }
  }

  const fmfPreview = React.useMemo(() => {
    const stage4 = stage4FmfCompleteSchema.safeParse(coerceStage4Draft(fmfDraft));
    const normalizedMindset = coerceStage2Draft(mindsetDraft);
    // Prefer locked probe answers as the source of truth for selectedProbeIds.
    // Regenerated Stage 1 probes can differ from the set answered in Stage 2.
    const lockedProbeIds =
      normalizedMindset.probeAnswers?.length === 5
        ? normalizedMindset.probeAnswers.map((row) => row.probeId)
        : normalizedMindset.selectedProbeIds?.length
          ? normalizedMindset.selectedProbeIds
          : probes.map((p) => p.id);
    const stage2 = stage2MindsetCompleteSchema.safeParse({
      ...normalizedMindset,
      selectedProbeIds: lockedProbeIds,
      probeAnswers: (normalizedMindset.probeAnswers || []).filter((row) =>
        lockedProbeIds.includes(row.probeId),
      ),
    });
    const stage3 = stage3CapabilityCompleteSchema.safeParse(capabilityDraft);

    const blockers: string[] = [];
    if (!stage4.success) {
      blockers.push(
        stage4.error.issues[0]?.message ||
          'Complete all three Stage 4 domain anchors.',
      );
    }
    if (!stage2.success) {
      blockers.push(
        stage2.error.issues[0]?.message ||
          'Stage 2 Mindset answers are incomplete or out of date. Re-open Mindset & Archetype and re-lock if needed.',
      );
    }
    if (!stage3.success) {
      blockers.push(
        stage3.error.issues[0]?.message ||
          'Stage 3 Capability answers are incomplete. Re-open Capability & Passion and re-lock if needed.',
      );
    }
    if (blockers.length || !stage4.success || !stage2.success || !stage3.success) {
      return { master: null as ReturnType<typeof buildPhase1Master> | null, blockers };
    }

    return {
      master: buildPhase1Master({
        stage1: profileDraft,
        stage2: stage2.data as Stage2MindsetComplete,
        stage3: stage3.data,
        stage4: stage4.data,
      }),
      blockers: [] as string[],
    };
  }, [fmfDraft, mindsetDraft, probes, capabilityDraft, profileDraft]);

  const fmfMaster = fmfPreview.master;

  if (loadingState) {
    return (
      <Box id={founderFitIds.page}>
        <Typography color="text.secondary">Loading Founder Fit…</Typography>
      </Box>
    );
  }

  return (
    <Box id={founderFitIds.page}>
      <Typography variant="h4" fontWeight={800} gutterBottom>
        {founderFitStepper.title}
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        {founderFitStepper.description}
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
          id={dashboardIds.stepper.root}
          component="nav"
          aria-label="Founder Fit sections"
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 1,
          }}
        >
          {founderFitStepper.sections.map((section, index) => {
            const active = section.id === sectionId;
            const complete = index < sectionIndex || sectionComplete(section.id);
            const reachable = canVisitSection(index);
            return (
              <Box
                key={section.id}
                id={dashboardIds.stepper.step(section.id)}
                component={reachable ? 'button' : 'span'}
                type={reachable ? 'button' : undefined}
                aria-current={active ? 'step' : undefined}
                aria-disabled={!reachable}
                onClick={
                  reachable
                    ? () => goToSection(section.id as FounderFitSectionId)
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

        {sectionId === 'profile' && screen !== 'explainer' ? (
          <Box
            component="nav"
            aria-label="Profile questionnaire pages"
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              columnGap: 0.75,
              rowGap: 0.5,
              mt: 1.25,
            }}
          >
            {profileFormPages.map((page, index) => {
              const active = screen === 'form' && page.id === profilePage;
              const complete =
                index < profilePageIndex || screen === 'diagnosis' || screen === 'report';
              const reachable =
                index <= profilePageIndex || screen === 'diagnosis' || screen === 'report';
              return (
                <React.Fragment key={page.id}>
                  {index > 0 ? (
                    <Typography
                      component="span"
                      variant="caption"
                      color="text.disabled"
                      aria-hidden
                      sx={{ userSelect: 'none' }}
                    >
                      &gt;
                    </Typography>
                  ) : null}
                  <Box
                    component={reachable ? 'button' : 'span'}
                    type={reachable ? 'button' : undefined}
                    aria-current={active ? 'step' : undefined}
                    onClick={
                      reachable
                        ? () => {
                            setError(null);
                            setProfilePage(page.id);
                            setScreen('form');
                            void saveProfileDraft(page.id, { trackSaving: false });
                          }
                        : undefined
                    }
                    sx={{
                      appearance: 'none',
                      border: 0,
                      background: 'none',
                      p: 0,
                      m: 0,
                      cursor: reachable ? 'pointer' : 'default',
                      typography: 'caption',
                      fontWeight: active ? 700 : 500,
                      color: active
                        ? 'primary.main'
                        : complete
                          ? 'success.main'
                          : 'text.secondary',
                      '&:hover': reachable ? { color: 'primary.main' } : undefined,
                    }}
                  >
                    {index + 1}. {page.label}
                  </Box>
                </React.Fragment>
              );
            })}
          </Box>
        ) : null}

        {sectionId === 'mindset' && (screen === 'diagnosis' || screen === 'report') ? (
          <Box
            component="nav"
            aria-label="Mindset diagnosis pages"
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              columnGap: 0.75,
              rowGap: 0.5,
              mt: 1.25,
            }}
          >
            {(
              [
                { id: 'diagnosis' as const, label: 'Diagnosis' },
                { id: 'report' as const, label: 'Report' },
              ] as const
            ).map((page, index) => {
              const active = screen === page.id;
              const reachable = screen === 'report' || page.id === 'diagnosis' || mindsetLocked;
              return (
                <React.Fragment key={page.id}>
                  {index > 0 ? (
                    <Typography
                      component="span"
                      variant="caption"
                      color="text.disabled"
                      aria-hidden
                      sx={{ userSelect: 'none' }}
                    >
                      &gt;
                    </Typography>
                  ) : null}
                  <Box
                    component={reachable ? 'button' : 'span'}
                    type={reachable ? 'button' : undefined}
                    aria-current={active ? 'step' : undefined}
                    onClick={reachable ? () => setScreen(page.id) : undefined}
                    sx={{
                      appearance: 'none',
                      border: 0,
                      background: 'none',
                      p: 0,
                      m: 0,
                      cursor: reachable ? 'pointer' : 'default',
                      typography: 'caption',
                      fontWeight: active ? 700 : 500,
                      color: active ? 'primary.main' : 'text.secondary',
                      '&:hover': reachable ? { color: 'primary.main' } : undefined,
                    }}
                  >
                    {index + 1}. {page.label}
                  </Box>
                </React.Fragment>
              );
            })}
          </Box>
        ) : null}

        {sectionId === 'capability' && screen !== 'explainer' ? (
          <Box
            component="nav"
            aria-label="Capability questionnaire pages"
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              columnGap: 0.75,
              rowGap: 0.5,
              mt: 1.25,
            }}
          >
            {capabilityFormPages.map((page, index) => {
              const active = screen === 'form' && page.id === capabilityPage;
              const complete =
                index < capabilityPageIndex || screen === 'diagnosis' || screen === 'report';
              const reachable =
                index <= capabilityPageIndex || screen === 'diagnosis' || screen === 'report';
              return (
                <React.Fragment key={page.id}>
                  {index > 0 ? (
                    <Typography
                      component="span"
                      variant="caption"
                      color="text.disabled"
                      aria-hidden
                      sx={{ userSelect: 'none' }}
                    >
                      &gt;
                    </Typography>
                  ) : null}
                  <Box
                    component={reachable ? 'button' : 'span'}
                    type={reachable ? 'button' : undefined}
                    aria-current={active ? 'step' : undefined}
                    onClick={
                      reachable
                        ? () => {
                            setError(null);
                            setCapabilityPage(page.id);
                            setScreen('form');
                            void saveCapabilityDraft(page.id, { trackSaving: false });
                          }
                        : undefined
                    }
                    sx={{
                      appearance: 'none',
                      border: 0,
                      background: 'none',
                      p: 0,
                      m: 0,
                      cursor: reachable ? 'pointer' : 'default',
                      typography: 'caption',
                      fontWeight: active ? 700 : 500,
                      color: active
                        ? 'primary.main'
                        : complete
                          ? 'success.main'
                          : 'text.secondary',
                      '&:hover': reachable ? { color: 'primary.main' } : undefined,
                    }}
                  >
                    {index + 1}. {page.label}
                  </Box>
                </React.Fragment>
              );
            })}
          </Box>
        ) : null}

        {sectionId === 'fmf' && screen === 'form' ? (
          <Box
            component="nav"
            aria-label="FMF domain anchor pages"
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              columnGap: 0.75,
              rowGap: 0.5,
              mt: 1.25,
            }}
          >
            {fmfFormPages.map((page, index) => {
              const active = page.id === fmfPage;
              const complete = index < fmfPageIndex;
              const reachable = index <= fmfPageIndex;
              return (
                <React.Fragment key={page.id}>
                  {index > 0 ? (
                    <Typography
                      component="span"
                      variant="caption"
                      color="text.disabled"
                      aria-hidden
                      sx={{ userSelect: 'none' }}
                    >
                      &gt;
                    </Typography>
                  ) : null}
                  <Box
                    component={reachable ? 'button' : 'span'}
                    type={reachable ? 'button' : undefined}
                    aria-current={active ? 'step' : undefined}
                    onClick={
                      reachable
                        ? () => {
                            setError(null);
                            setFmfPage(page.id);
                            setScreen('form');
                            void saveFmfDraft(page.id, { trackSaving: false });
                          }
                        : undefined
                    }
                    sx={{
                      appearance: 'none',
                      border: 0,
                      background: 'none',
                      p: 0,
                      m: 0,
                      cursor: reachable ? 'pointer' : 'default',
                      typography: 'caption',
                      fontWeight: active ? 700 : 500,
                      color: active
                        ? 'primary.main'
                        : complete
                          ? 'success.main'
                          : 'text.secondary',
                      '&:hover': reachable ? { color: 'primary.main' } : undefined,
                    }}
                  >
                    {index + 1}. {page.label}
                  </Box>
                </React.Fragment>
              );
            })}
          </Box>
        ) : null}

        {sectionId === 'fmf' && (screen === 'diagnosis' || screen === 'report') ? (
          <Box
            component="nav"
            aria-label="FMF diagnosis pages"
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              columnGap: 0.75,
              rowGap: 0.5,
              mt: 1.25,
            }}
          >
            {(
              [
                { id: 'diagnosis' as const, label: 'Diagnosis' },
                { id: 'report' as const, label: 'Report' },
              ] as const
            ).map((page, index) => {
              const active = screen === page.id;
              const reachable = screen === 'report' || page.id === 'diagnosis' || phase1Locked;
              return (
                <React.Fragment key={page.id}>
                  {index > 0 ? (
                    <Typography
                      component="span"
                      variant="caption"
                      color="text.disabled"
                      aria-hidden
                      sx={{ userSelect: 'none' }}
                    >
                      &gt;
                    </Typography>
                  ) : null}
                  <Box
                    component={reachable ? 'button' : 'span'}
                    type={reachable ? 'button' : undefined}
                    aria-current={active ? 'step' : undefined}
                    onClick={reachable ? () => setScreen(page.id) : undefined}
                    sx={{
                      appearance: 'none',
                      border: 0,
                      background: 'none',
                      p: 0,
                      m: 0,
                      cursor: reachable ? 'pointer' : 'default',
                      typography: 'caption',
                      fontWeight: active ? 700 : 500,
                      color: active ? 'primary.main' : 'text.secondary',
                      '&:hover': reachable ? { color: 'primary.main' } : undefined,
                    }}
                  >
                    {index + 1}. {page.label}
                  </Box>
                </React.Fragment>
              );
            })}
          </Box>
        ) : null}
      </Box>

      <Typography variant="caption" color="text.secondary" sx={{ display: { md: 'none' }, mb: 2 }}>
        Step {sectionIndex + 1} of {founderFitStepper.sections.length} · {explainer.title}
      </Typography>

      {error &&
      sectionId !== 'profile' &&
      sectionId !== 'mindset' &&
      sectionId !== 'capability' &&
      sectionId !== 'fmf' ? (
        <Alert severity="error" sx={{ mb: 2 }}>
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
            welcome={
              sectionId === 'profile'
                ? {
                    eyebrow: profileWelcomeCopy.eyebrow,
                    title: profileWelcomeCopy.title,
                    paragraphs: profileWelcomeCopy.paragraphs,
                  }
                : undefined
            }
            visual={{ ...explainer.visual, id: ids.visual }}
          />
          <StageStepFooter
            primaryId={ids.next}
            primaryLabel={sectionId === 'profile' ? profileWelcomeCopy.beginLabel : 'Next'}
            onPrimary={() => {
              if (sectionId === 'profile') setProfilePage('ingestion');
              if (sectionId === 'capability') setCapabilityPage('self_eval');
              if (sectionId === 'fmf') setFmfPage('industry');
              setScreen('form');
            }}
            onBack={
              sectionIndex > 0
                ? () => {
                    const prev = founderFitStepper.sections[sectionIndex - 1];
                    goToSection(prev.id as FounderFitSectionId);
                    if (!sectionComplete(prev.id)) {
                      setScreen('form');
                      if (prev.id === 'profile') setProfilePage('scope');
                      if (prev.id === 'capability') setCapabilityPage('ikigai');
                      if (prev.id === 'fmf') setFmfPage('value');
                      if (prev.id === 'mindset') setScreen('form');
                    }
                  }
                : undefined
            }
            backId={ids.back}
          />
        </>
      ) : null}

      {screen === 'form' && sectionId === 'profile' ? (
        <>
          <ProfileAmbitionForm
            page={profilePage}
            value={profileDraft}
            error={error}
            onChange={(next) => {
              setProfileDraft(next);
              setError(null);
            }}
          />
          <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ mt: 3 }}>
            <Button id={ids.back} variant="outlined" onClick={() => backProfilePage()}>
              Back
            </Button>
            <Button
              variant="outlined"
              disabled={saving || profileLocked}
              onClick={() => saveProfileDraft(profilePage)}
            >
              {profileFormCopy.saveDraftLabel}
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving}
              onClick={() => continueProfilePage()}
            >
              {profilePage === 'scope'
                ? profileFormCopy.continueDiagnosisLabel
                : profileFormCopy.continueLabel}
            </Button>
          </Stack>
        </>
      ) : null}

      {screen === 'form' && sectionId === 'mindset' ? (
        <>
          <MindsetArchetypeForm
            value={mindsetDraft}
            probes={probes.length ? probes : probesFromStage1Draft(profileDraft)}
            error={error}
            onChange={(next) => {
              setMindsetDraft(next);
              setError(null);
            }}
          />
          <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ mt: 3 }}>
            <Button id={ids.back} variant="outlined" onClick={() => setScreen('explainer')}>
              Back
            </Button>
            <Button
              variant="outlined"
              disabled={saving || mindsetLocked || !profileLocked}
              onClick={() => saveMindsetDraft('form')}
            >
              {mindsetFormCopy.saveDraftLabel}
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving || !profileLocked}
              onClick={() => continueMindsetToDiagnosis()}
            >
              {mindsetFormCopy.continueDiagnosisLabel}
            </Button>
          </Stack>
        </>
      ) : null}

      {screen === 'form' && sectionId === 'capability' ? (
        <>
          <CapabilityPassionForm
            page={capabilityPage}
            value={capabilityDraft}
            error={error}
            onChange={(next) => {
              setCapabilityDraft(next);
              setError(null);
            }}
          />
          <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ mt: 3 }}>
            <Button id={ids.back} variant="outlined" onClick={() => backCapabilityPage()}>
              Back
            </Button>
            <Button
              variant="outlined"
              disabled={saving || capabilityLocked || !mindsetLocked}
              onClick={() => saveCapabilityDraft(capabilityPage)}
            >
              {capabilityFormCopy.saveDraftLabel}
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving || !mindsetLocked}
              onClick={() => continueCapabilityPage()}
            >
              {capabilityPage === 'ikigai'
                ? capabilityFormCopy.continueDiagnosisLabel
                : capabilityFormCopy.continueLabel}
            </Button>
          </Stack>
        </>
      ) : null}

      {screen === 'form' && sectionId === 'fmf' ? (
        <>
          <FmfSynthesisForm
            page={fmfPage}
            value={fmfDraft}
            error={error}
            onChange={(next) => {
              setFmfDraft(next);
              setError(null);
            }}
          />
          <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ mt: 3 }}>
            <Button id={ids.back} type="button" variant="outlined" onClick={() => backFmfPage()}>
              Back
            </Button>
            <Button
              type="button"
              variant="outlined"
              disabled={saving || phase1Locked}
              onClick={() => saveFmfDraft(fmfPage)}
            >
              {fmfFormCopy.saveDraftLabel}
            </Button>
            <Button
              id={ids.continue}
              type="button"
              variant="contained"
              disabled={saving || Boolean(validateFmfFormPage(fmfPage, fmfDraft))}
              onClick={() => continueFmfPage()}
            >
              {fmfPage === 'value'
                ? fmfFormCopy.continueDiagnosisLabel
                : fmfFormCopy.continueLabel}
            </Button>
          </Stack>
        </>
      ) : null}

      {screen === 'diagnosis' && sectionId === 'profile' ? (
        <>
          <ProfileDiagnosis draft={profileDraft} />
          {error ? (
            <Alert id={ids.error} severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          ) : null}
          <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ mt: 3 }}>
            <Button
              id={ids.back}
              variant="outlined"
              onClick={() => {
                setProfilePage('scope');
                setScreen('form');
              }}
            >
              Back
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving}
              onClick={() => {
                if (profileLocked) {
                  goNextSection();
                  return;
                }
                void lockProfile();
              }}
            >
              {profileLocked ? 'Continue to Mindset' : profileFormCopy.lockLabel}
            </Button>
          </Stack>
        </>
      ) : null}

      {screen === 'diagnosis' && sectionId === 'mindset' ? (
        <>
          {mindsetScore ? (
            <MindsetDiagnosis score={mindsetScore} />
          ) : (
            <Alert severity="warning">Complete all anchors and probes to see diagnosis.</Alert>
          )}
          {error ? (
            <Alert id={ids.error} severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          ) : null}
          <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ mt: 3 }}>
            <Button id={ids.back} variant="outlined" onClick={() => setScreen('form')}>
              Back
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving || !mindsetScore}
              onClick={() => {
                if (mindsetLocked) {
                  setScreen('report');
                  return;
                }
                void continueMindsetFromDiagnosis();
              }}
            >
              {mindsetFormCopy.continueReportLabel}
            </Button>
          </Stack>
        </>
      ) : null}

      {screen === 'report' && sectionId === 'mindset' ? (
        <>
          {mindsetScore ? (
            <MindsetArchetypeReport
              score={mindsetScore}
              acknowledged={Boolean(mindsetDraft.acknowledged)}
              onAcknowledgeChange={(next) => {
                setMindsetDraft({ ...mindsetDraft, acknowledged: next });
                setError(null);
              }}
            />
          ) : (
            <Alert severity="warning">Complete all anchors and probes to see the report.</Alert>
          )}
          {error ? (
            <Alert id={ids.error} severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          ) : null}
          <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ mt: 3 }}>
            <Button id={ids.back} variant="outlined" onClick={() => setScreen('diagnosis')}>
              Back
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving || !mindsetScore}
              onClick={() => {
                if (mindsetLocked) {
                  goNextSection();
                  return;
                }
                void lockMindset();
              }}
            >
              {mindsetLocked ? 'Continue to Capability' : mindsetFormCopy.lockLabel}
            </Button>
          </Stack>
        </>
      ) : null}

      {screen === 'diagnosis' && sectionId === 'capability' ? (
        <>
          {capabilityScore &&
          stage3CapabilityCompleteSchema.safeParse(capabilityDraft).success ? (
            <CapabilityDiagnosis
              draft={stage3CapabilityCompleteSchema.parse(capabilityDraft)}
              score={capabilityScore}
              acknowledged={Boolean(capabilityDraft.acknowledged)}
              onAcknowledgeChange={(next) => {
                setCapabilityDraft({ ...capabilityDraft, acknowledged: next });
                setError(null);
              }}
              founderProfileLabel={
                mindsetScore?.primaryLabel ||
                (mindsetDraft.anchors.spark
                  ? mindsetArchetypeLabels[
                      mindsetDraft.anchors.spark as keyof typeof mindsetArchetypeLabels
                    ]
                  : undefined)
              }
              ventureScopeLabel={
                profileDraft.governance.ventureArchetype === 'venture_scale'
                  ? 'Venture-scale'
                  : profileDraft.governance.ventureArchetype === 'bootstrapped_cashflow'
                    ? 'Bootstrapped Cash-Flow'
                    : profileDraft.governance.ventureArchetype === 'side_hustle'
                      ? 'Side Hustle'
                      : undefined
              }
            />
          ) : (
            <Alert severity="warning">Complete all self-evals and Ikigai fields to see diagnosis.</Alert>
          )}
          {error ? (
            <Alert id={ids.error} severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          ) : null}
          <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ mt: 3 }}>
            <Button
              id={ids.back}
              variant="outlined"
              onClick={() => {
                setCapabilityPage('ikigai');
                setScreen('form');
              }}
            >
              Back
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving || !capabilityScore}
              onClick={() => {
                if (capabilityLocked) {
                  goNextSection();
                  return;
                }
                void lockCapability();
              }}
            >
              {capabilityLocked ? 'Continue to FMF' : capabilityFormCopy.lockLabel}
            </Button>
          </Stack>
        </>
      ) : null}

      {screen === 'diagnosis' && sectionId === 'fmf' ? (
        <>
          {fmfMaster ? (
            <FmfDiagnosis master={fmfMaster} />
          ) : (
            <Alert severity="warning">
              {fmfPreview.blockers.length
                ? fmfPreview.blockers.join(' ')
                : 'Complete domain anchors and prior stages to preview FMF diagnosis.'}
            </Alert>
          )}
          {error ? (
            <Alert id={ids.error} severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          ) : null}
          <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ mt: 3 }}>
            <Button
              id={ids.back}
              variant="outlined"
              onClick={() => {
                setFmfPage('value');
                setScreen('form');
              }}
            >
              Back
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving || !fmfMaster}
              onClick={() => {
                if (phase1Locked) {
                  setScreen('report');
                  return;
                }
                void continueFmfFromDiagnosis();
              }}
            >
              {fmfFormCopy.continueReportLabel}
            </Button>
          </Stack>
        </>
      ) : null}

      {screen === 'report' && sectionId === 'fmf' ? (
        <>
          {fmfMaster ? (
            <FmfSynthesisReport
              id={`${ids.diagnosis}-report`}
              master={fmfMaster}
              domainAnchors={fmfDraft.anchors}
            />
          ) : (
            <Alert severity="warning">
              {fmfPreview.blockers.length
                ? fmfPreview.blockers.join(' ')
                : 'Complete domain anchors and prior stages to preview the FMF report.'}
            </Alert>
          )}
          {error ? (
            <Alert id={ids.error} severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          ) : null}
          {phase1Locked && ideationUnlocked ? (
            <Alert severity="success" sx={{ mt: 2 }}>
              {fmfFormCopy.unlockedIdeationHint}
            </Alert>
          ) : null}
          <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ mt: 3 }}>
            <Button id={ids.back} variant="outlined" onClick={() => setScreen('diagnosis')}>
              Back
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving || !fmfMaster || (phase1Locked && !ideationUnlocked)}
              onClick={() => {
                if (phase1Locked) return;
                void lockPhase1();
              }}
            >
              {phase1Locked ? 'Phase 1 locked' : fmfFormCopy.lockLabel}
            </Button>
          </Stack>
        </>
      ) : null}
    </Box>
  );
}
