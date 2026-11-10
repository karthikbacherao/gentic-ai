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
  fmfFormCopy,
  founderFitStepper,
  mindsetFormCopy,
  profileFormCopy,
  type FounderFitSectionId,
} from '@/cms/founder-fit';
import { SectionExplainer } from './SectionExplainer';
import { StageStepFooter } from './StageStepFooter';
import { CapabilityDiagnosis } from '@/components/founder-fit/CapabilityDiagnosis';
import { CapabilityPassionForm } from '@/components/founder-fit/CapabilityPassionForm';
import { FmfDiagnosis } from '@/components/founder-fit/FmfDiagnosis';
import { FmfSynthesisForm } from '@/components/founder-fit/FmfSynthesisForm';
import { MindsetArchetypeForm } from '@/components/founder-fit/MindsetArchetypeForm';
import { MindsetDiagnosis } from '@/components/founder-fit/MindsetDiagnosis';
import { ProfileAmbitionForm } from '@/components/founder-fit/ProfileAmbitionForm';
import { ProfileDiagnosis } from '@/components/founder-fit/ProfileDiagnosis';
import {
  emptyStage1Draft,
  stage1ProfileCompleteSchema,
  type Stage1ProfileDraft,
} from '@/lib/founder-fit/artifacts/stage1-schema';
import {
  emptyStage2Draft,
  stage2MindsetCompleteSchema,
  type Stage2MindsetComplete,
  type Stage2MindsetDraft,
} from '@/lib/founder-fit/artifacts/stage2-schema';
import {
  emptyStage3Draft,
  stage3CapabilityCompleteSchema,
  type Stage3CapabilityDraft,
} from '@/lib/founder-fit/artifacts/stage3-schema';
import {
  emptyStage4Draft,
  stage4FmfCompleteSchema,
  type Stage4FmfDraft,
} from '@/lib/founder-fit/artifacts/stage4-schema';
import { probesFromStage1Draft } from '@/lib/founder-fit/probes/from-stage1';
import type { GeneratedProbe } from '@/lib/founder-fit/probes/rule-engine';
import { scoreArchetype } from '@/lib/founder-fit/scoring/archetype';
import { scoreCompetencies } from '@/lib/founder-fit/scoring/competency';
import { buildPhase1Master } from '@/lib/founder-fit/scoring/phase1-master';

export type SectionScreen = 'explainer' | 'form' | 'diagnosis';

type Props = {
  initialSectionId?: FounderFitSectionId;
  initialScreen?: SectionScreen;
};

export function SectionFlow({
  initialSectionId = 'profile',
  initialScreen = 'explainer',
}: Props) {
  const [sectionId, setSectionId] = React.useState<FounderFitSectionId>(initialSectionId);
  const [screen, setScreen] = React.useState<SectionScreen>(initialScreen);
  const [profileDraft, setProfileDraft] = React.useState<Stage1ProfileDraft>(emptyStage1Draft());
  const [profileLocked, setProfileLocked] = React.useState(false);
  const [mindsetDraft, setMindsetDraft] = React.useState<Stage2MindsetDraft>(emptyStage2Draft());
  const [mindsetLocked, setMindsetLocked] = React.useState(false);
  const [capabilityDraft, setCapabilityDraft] =
    React.useState<Stage3CapabilityDraft>(emptyStage3Draft());
  const [capabilityLocked, setCapabilityLocked] = React.useState(false);
  const [fmfDraft, setFmfDraft] = React.useState<Stage4FmfDraft>(emptyStage4Draft());
  const [phase1Locked, setPhase1Locked] = React.useState(false);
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
        const nextScreen = data.founderFit?.currentScreen as SectionScreen | undefined;
        if (step && founderFitStepper.sections.some((s) => s.id === step)) {
          setSectionId(step as FounderFitSectionId);
        }
        if (nextScreen === 'explainer' || nextScreen === 'form' || nextScreen === 'diagnosis') {
          setScreen(nextScreen);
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

  async function saveProfileDraft(nextScreen: SectionScreen = screen) {
    setSaving(true);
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
      setSaving(false);
    }
  }

  async function continueProfileToDiagnosis() {
    const parsed = stage1ProfileCompleteSchema.safeParse(profileDraft);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please complete all required fields.');
      return;
    }
    const saved = await saveProfileDraft('diagnosis');
    if (!saved) return;
    setScreen('diagnosis');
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

  async function saveMindsetDraft(nextScreen: SectionScreen = screen) {
    setSaving(true);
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
      setSaving(false);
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

  async function saveCapabilityDraft(nextScreen: SectionScreen = screen) {
    setSaving(true);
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
      setSaving(false);
    }
  }

  async function continueCapabilityToDiagnosis() {
    const parsed = stage3CapabilityCompleteSchema.safeParse(capabilityDraft);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Complete all self-evals and Ikigai fields.');
      return;
    }
    const saved = await saveCapabilityDraft('diagnosis');
    if (!saved) return;
    setScreen('diagnosis');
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

  async function saveFmfDraft(nextScreen: SectionScreen = screen) {
    setSaving(true);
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
      setSaving(false);
    }
  }

  async function continueFmfToDiagnosis() {
    const parsed = stage4FmfCompleteSchema.safeParse(fmfDraft);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Complete all three domain anchors.');
      return;
    }
    const saved = await saveFmfDraft('diagnosis');
    if (!saved) return;
    setScreen('diagnosis');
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

  const fmfMaster = React.useMemo(() => {
    const stage4 = stage4FmfCompleteSchema.safeParse(fmfDraft);
    const stage2 = stage2MindsetCompleteSchema.safeParse({
      ...mindsetDraft,
      selectedProbeIds:
        mindsetDraft.selectedProbeIds?.length
          ? mindsetDraft.selectedProbeIds
          : probes.map((p) => p.id),
    });
    const stage3 = stage3CapabilityCompleteSchema.safeParse(capabilityDraft);
    if (!stage4.success || !stage2.success || !stage3.success) return null;
    return buildPhase1Master({
      stage1: profileDraft,
      stage2: stage2.data as Stage2MindsetComplete,
      stage3: stage3.data,
      stage4: stage4.data,
    });
  }, [fmfDraft, mindsetDraft, probes, capabilityDraft, profileDraft]);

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
        id={dashboardIds.stepper.root}
        component="nav"
        aria-label="Founder Fit sections"
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 1,
          mb: 3,
          pb: 2,
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        {founderFitStepper.sections.map((section, index) => {
          const active = section.id === sectionId;
          const complete = index < sectionIndex || sectionComplete(section.id);
          return (
            <Box
              key={section.id}
              id={dashboardIds.stepper.step(section.id)}
              aria-current={active ? 'step' : undefined}
              sx={{
                px: 1.5,
                py: 0.75,
                borderRadius: 999,
                bgcolor: active ? 'primary.main' : complete ? 'rgba(99,102,241,0.12)' : 'grey.100',
                color: active ? 'primary.contrastText' : 'text.primary',
                typography: 'body2',
                fontWeight: active ? 700 : 500,
              }}
            >
              {index + 1}. {section.label}
            </Box>
          );
        })}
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
            visual={{ ...explainer.visual, id: ids.visual }}
          />
          <StageStepFooter
            primaryId={ids.next}
            primaryLabel="Next"
            onPrimary={() => setScreen('form')}
            onBack={
              sectionIndex > 0
                ? () => {
                    const prev = founderFitStepper.sections[sectionIndex - 1];
                    setSectionId(prev.id as FounderFitSectionId);
                    if (prev.id === 'profile' && profileLocked) setScreen('diagnosis');
                    else if (prev.id === 'mindset' && mindsetLocked) setScreen('diagnosis');
                    else if (prev.id === 'capability' && capabilityLocked) setScreen('diagnosis');
                    else if (prev.id === 'fmf' && phase1Locked) setScreen('diagnosis');
                    else setScreen('form');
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
            value={profileDraft}
            error={error}
            onChange={(next) => {
              setProfileDraft(next);
              setError(null);
            }}
          />
          <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ mt: 3 }}>
            <Button id={ids.back} variant="outlined" onClick={() => setScreen('explainer')}>
              Back
            </Button>
            <Button
              variant="outlined"
              disabled={saving || profileLocked}
              onClick={() => saveProfileDraft('form')}
            >
              {profileFormCopy.saveDraftLabel}
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving || profileLocked}
              onClick={() => continueProfileToDiagnosis()}
            >
              {profileFormCopy.continueDiagnosisLabel}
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
              disabled={saving || mindsetLocked || !profileLocked}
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
            value={capabilityDraft}
            error={error}
            onChange={(next) => {
              setCapabilityDraft(next);
              setError(null);
            }}
          />
          <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ mt: 3 }}>
            <Button id={ids.back} variant="outlined" onClick={() => setScreen('explainer')}>
              Back
            </Button>
            <Button
              variant="outlined"
              disabled={saving || capabilityLocked || !mindsetLocked}
              onClick={() => saveCapabilityDraft('form')}
            >
              {capabilityFormCopy.saveDraftLabel}
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving || capabilityLocked || !mindsetLocked}
              onClick={() => continueCapabilityToDiagnosis()}
            >
              {capabilityFormCopy.continueDiagnosisLabel}
            </Button>
          </Stack>
        </>
      ) : null}

      {screen === 'form' && sectionId === 'fmf' ? (
        <>
          <FmfSynthesisForm
            value={fmfDraft}
            error={error}
            onChange={(next) => {
              setFmfDraft(next);
              setError(null);
            }}
          />
          <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ mt: 3 }}>
            <Button id={ids.back} variant="outlined" onClick={() => setScreen('explainer')}>
              Back
            </Button>
            <Button
              variant="outlined"
              disabled={saving || phase1Locked || !capabilityLocked}
              onClick={() => saveFmfDraft('form')}
            >
              {fmfFormCopy.saveDraftLabel}
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving || phase1Locked || !capabilityLocked}
              onClick={() => continueFmfToDiagnosis()}
            >
              {fmfFormCopy.continueDiagnosisLabel}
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
              disabled={profileLocked}
              onClick={() => setScreen('form')}
            >
              Back
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving || profileLocked}
              onClick={() => lockProfile()}
            >
              {profileLocked ? 'Profile locked' : profileFormCopy.lockLabel}
            </Button>
          </Stack>
        </>
      ) : null}

      {screen === 'diagnosis' && sectionId === 'mindset' ? (
        <>
          {mindsetScore ? (
            <MindsetDiagnosis
              score={mindsetScore}
              acknowledged={Boolean(mindsetDraft.acknowledged)}
              onAcknowledgeChange={(next) => {
                setMindsetDraft({ ...mindsetDraft, acknowledged: next });
                setError(null);
              }}
            />
          ) : (
            <Alert severity="warning">Complete all anchors and probes to see diagnosis.</Alert>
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
              disabled={mindsetLocked}
              onClick={() => setScreen('form')}
            >
              Back
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving || mindsetLocked || !mindsetScore}
              onClick={() => lockMindset()}
            >
              {mindsetLocked ? 'Mindset locked' : mindsetFormCopy.lockLabel}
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
              disabled={capabilityLocked}
              onClick={() => setScreen('form')}
            >
              Back
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving || capabilityLocked || !capabilityScore}
              onClick={() => lockCapability()}
            >
              {capabilityLocked ? 'Capability locked' : capabilityFormCopy.lockLabel}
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
              Complete domain anchors and prior stages to preview FMF diagnosis.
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
            <Button
              id={ids.back}
              variant="outlined"
              disabled={phase1Locked}
              onClick={() => setScreen('form')}
            >
              Back
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving || phase1Locked || !fmfMaster}
              onClick={() => lockPhase1()}
            >
              {phase1Locked ? 'Phase 1 locked' : fmfFormCopy.lockLabel}
            </Button>
          </Stack>
        </>
      ) : null}
    </Box>
  );
}
