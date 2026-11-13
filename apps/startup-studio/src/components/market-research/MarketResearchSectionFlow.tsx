'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {
  marketResearchCopy,
  marketResearchExplainers,
  marketResearchIds,
  marketResearchSectionIds,
  marketResearchStepper,
  type MarketResearchCmsSectionId,
} from '@/cms/market-research';
import { SectionExplainer } from '@/components/dashboard/SectionExplainer';
import { StageStepFooter } from '@/components/dashboard/StageStepFooter';
import {
  emptyDossierDraft,
  type DossierDraft,
} from '@/lib/market-research/artifacts/dossier-schema';
import {
  emptyPrimaryLogDraft,
  type PrimaryLogDraft,
} from '@/lib/market-research/artifacts/primary-log-schema';
import {
  emptyResearchScopeDraft,
  type ResearchScopeDraft,
} from '@/lib/market-research/artifacts/scope-schema';
import type { Phase3Master } from '@/lib/market-research/artifacts/phase3-master-schema';
import type { AssumptionSliderBand } from '@/lib/market-research/sizing/assumption-bands';
import { valueSharePctToFraction } from '@/lib/market-research/sizing/assumption-bands';
import { DossierSection } from './DossierSection';
import { ScopeSection } from './ScopeSection';
import { SizingSection, type SizingAssumptions } from './SizingSection';
import { SufficiencySection } from './SufficiencySection';

export type MarketResearchScreen = 'explainer' | 'form' | 'report';

type Props = {
  initialSectionId?: MarketResearchCmsSectionId;
  initialScreen?: MarketResearchScreen;
};

const SECTION_API: Record<MarketResearchCmsSectionId, string> = {
  scope: '/api/market-research/steps/scope',
  secondary: '/api/market-research/steps/secondary',
  sufficiency: '/api/market-research/steps/sufficiency',
  sizing: '/api/market-research/steps/sizing',
};

function isSectionId(value: string | undefined | null): value is MarketResearchCmsSectionId {
  return Boolean(value && (marketResearchSectionIds as readonly string[]).includes(value));
}

function isScreen(value: string | undefined | null): value is MarketResearchScreen {
  return value === 'explainer' || value === 'form' || value === 'report';
}

function landingScreenForSection(
  id: MarketResearchCmsSectionId,
  locked: boolean,
): MarketResearchScreen {
  if (!locked) return 'explainer';
  if (id === 'sizing') return 'report';
  return 'form';
}

export function MarketResearchSectionFlow({
  initialSectionId = 'scope',
  initialScreen = 'explainer',
}: Props) {
  const router = useRouter();
  const [sectionId, setSectionId] =
    React.useState<MarketResearchCmsSectionId>(initialSectionId);
  const [screen, setScreen] = React.useState<MarketResearchScreen>(initialScreen);

  const [scopeDraft, setScopeDraft] = React.useState<ResearchScopeDraft>(emptyResearchScopeDraft());
  const [scopeLocked, setScopeLocked] = React.useState(false);
  const [dossierDraft, setDossierDraft] = React.useState<DossierDraft>(emptyDossierDraft());
  const [dossierLocked, setDossierLocked] = React.useState(false);
  const [sufficiencyDraft, setSufficiencyDraft] =
    React.useState<PrimaryLogDraft>(emptyPrimaryLogDraft());
  const [sufficiencyLocked, setSufficiencyLocked] = React.useState(false);
  const [sizingLocked, setSizingLocked] = React.useState(false);
  const [sizingMaster, setSizingMaster] = React.useState<Phase3Master | null>(null);
  const [assumptionBands, setAssumptionBands] = React.useState<AssumptionSliderBand[]>([]);
  const [sizingAssumptions, setSizingAssumptions] = React.useState<SizingAssumptions | null>(null);

  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [loadingState, setLoadingState] = React.useState(true);
  const [researchRunning, setResearchRunning] = React.useState(false);
  const [jobStatus, setJobStatus] = React.useState<string>('idle');
  const [jobError, setJobError] = React.useState<string | null>(null);
  const pollRef = React.useRef<ReturnType<typeof setInterval> | null>(null);

  const sectionIndex = marketResearchStepper.sections.findIndex((s) => s.id === sectionId);
  const ids = marketResearchIds.section(sectionId);
  const explainer = marketResearchExplainers[sectionId];

  const lockedFor = React.useCallback(
    (id: MarketResearchCmsSectionId) => {
      if (id === 'scope') return scopeLocked;
      if (id === 'secondary') return dossierLocked;
      if (id === 'sufficiency') return sufficiencyLocked;
      return sizingLocked;
    },
    [scopeLocked, dossierLocked, sufficiencyLocked, sizingLocked],
  );

  const stopPolling = React.useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  React.useEffect(() => () => stopPolling(), [stopPolling]);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch('/api/market-research/state', {
          credentials: 'same-origin',
        });
        if (!response.ok) return;
        const data = (await response.json()) as {
          marketResearch?: { currentStep?: string; currentScreen?: string; status?: string };
          scope?: { draft?: ResearchScopeDraft; locked?: boolean };
          dossier?: { draft?: DossierDraft; locked?: boolean };
          sufficiency?: { draft?: PrimaryLogDraft; locked?: boolean };
          sizing?: { draft?: Phase3Master | null; locked?: boolean; payload?: unknown };
        };
        if (cancelled) return;

        if (data.scope?.draft) {
          setScopeDraft({ ...emptyResearchScopeDraft(), ...data.scope.draft });
        }
        if (data.scope?.locked) setScopeLocked(true);
        if (data.dossier?.draft) {
          setDossierDraft({ ...emptyDossierDraft(), ...data.dossier.draft });
        }
        if (data.dossier?.locked) setDossierLocked(true);
        if (data.sufficiency?.draft) {
          setSufficiencyDraft({ ...emptyPrimaryLogDraft(), ...data.sufficiency.draft });
        }
        if (data.sufficiency?.locked) setSufficiencyLocked(true);
        if (data.sizing?.locked) setSizingLocked(true);
        const sizingPayload = data.sizing?.payload as
          | { draft?: Phase3Master; locked?: Phase3Master }
          | Phase3Master
          | null
          | undefined;
        if (sizingPayload) {
          const master =
            sizingPayload &&
            typeof sizingPayload === 'object' &&
            'locked' in sizingPayload &&
            sizingPayload.locked
              ? sizingPayload.locked
              : sizingPayload &&
                  typeof sizingPayload === 'object' &&
                  'draft' in sizingPayload &&
                  sizingPayload.draft
                ? sizingPayload.draft
                : (sizingPayload as Phase3Master);
          if (master && 'displayTable' in master) setSizingMaster(master);
        }

        const step = data.marketResearch?.currentStep;
        const scr = data.marketResearch?.currentScreen;
        if (isSectionId(step)) {
          setSectionId(step);
          setScreen(
            isScreen(scr) ? scr : landingScreenForSection(step, lockedFor(step)),
          );
        } else if (data.scope?.locked && !data.dossier?.locked) {
          setSectionId('secondary');
          setScreen('explainer');
        } else if (data.dossier?.locked && !data.sufficiency?.locked) {
          setSectionId('sufficiency');
          setScreen('explainer');
        } else if (data.sufficiency?.locked) {
          setSectionId('sizing');
          setScreen(data.sizing?.locked ? 'report' : 'explainer');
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

  async function saveDraft(options?: { trackSaving?: boolean }) {
    if (sectionId !== 'scope' || scopeLocked) return true;
    const track = options?.trackSaving !== false;
    if (track) setSaving(true);
    setError(null);
    try {
      const response = await fetch(SECTION_API.scope, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ draft: scopeDraft, screen }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error || 'Could not save draft');
        return false;
      }
      return true;
    } catch {
      setError('Network error while saving');
      return false;
    } finally {
      if (track) setSaving(false);
    }
  }

  async function lockCurrentSection(): Promise<boolean> {
    if (sectionId !== 'scope') {
      setError('Use the section actions to lock this stage.');
      return false;
    }
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(SECTION_API.scope, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ draft: scopeDraft }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        locked?: boolean;
      } | null;
      if (!response.ok) {
        setError(data?.error || 'Could not lock research scope');
        return false;
      }
      setScopeLocked(true);
      setSectionId('secondary');
      setScreen('explainer');
      return true;
    } catch {
      setError('Network error while locking');
      return false;
    } finally {
      setSaving(false);
    }
  }

  function startJobPoll(jobId: string) {
    stopPolling();
    pollRef.current = setInterval(() => {
      void (async () => {
        try {
          const response = await fetch(`/api/market-research/research/${jobId}`, {
            credentials: 'same-origin',
          });
          if (!response.ok) return;
          const data = (await response.json()) as {
            job?: { status?: string; error?: string | null };
            dossier?: DossierDraft;
          };
          if (data.job?.status) setJobStatus(data.job.status);
          if (data.job?.error) setJobError(data.job.error);
          if (data.dossier) {
            setDossierDraft({ ...emptyDossierDraft(), ...data.dossier });
          }
          if (
            data.job?.status === 'succeeded' ||
            data.job?.status === 'failed' ||
            data.job?.status === 'cancelled'
          ) {
            setResearchRunning(false);
            stopPolling();
          }
        } catch {
          // keep polling
        }
      })();
    }, 2500);
  }

  async function runSecondaryResearch() {
    setResearchRunning(true);
    setJobError(null);
    setError(null);
    setJobStatus('queued');
    try {
      const response = await fetch(SECTION_API.secondary, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ action: 'run' }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        jobId?: string;
        status?: string;
        draft?: DossierDraft;
      } | null;
      if (!response.ok) {
        setError(data?.error || 'Could not start secondary research');
        setResearchRunning(false);
        setJobStatus('failed');
        return;
      }
      if (data?.draft) setDossierDraft({ ...emptyDossierDraft(), ...data.draft });
      if (data?.status) setJobStatus(data.status);
      if (data?.status === 'succeeded') {
        setResearchRunning(false);
        return;
      }
      if (data?.jobId) startJobPoll(data.jobId);
    } catch {
      setError('Network error while starting research');
      setResearchRunning(false);
      setJobStatus('failed');
    }
  }

  async function lockDossier(): Promise<boolean> {
    if (dossierLocked) {
      setSectionId('sufficiency');
      setScreen('explainer');
      return true;
    }
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(SECTION_API.secondary, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ action: 'lock', draft: dossierDraft }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        locked?: boolean;
        payload?: DossierDraft;
      } | null;
      if (!response.ok) {
        setError(data?.error || 'Could not lock secondary dossier');
        return false;
      }
      if (data?.payload) {
        setDossierDraft({ ...emptyDossierDraft(), ...data.payload });
      }
      setDossierLocked(true);
      setSectionId('sufficiency');
      setScreen('explainer');
      return true;
    } catch {
      setError('Network error while locking dossier');
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function initSufficiencyDraft() {
    try {
      const response = await fetch(SECTION_API.sufficiency, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ action: 'init' }),
      });
      if (!response.ok) return;
      const data = (await response.json()) as { draft?: PrimaryLogDraft };
      if (data.draft) setSufficiencyDraft({ ...emptyPrimaryLogDraft(), ...data.draft });
    } catch {
      // ignore — form can still POST init later
    }
  }

  async function saveSufficiencyDraft() {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(SECTION_API.sufficiency, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ draft: sufficiencyDraft, screen: 'form' }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        draft?: PrimaryLogDraft;
      } | null;
      if (!response.ok) {
        setError(data?.error || 'Could not save sufficiency draft');
        return false;
      }
      if (data?.draft) setSufficiencyDraft({ ...emptyPrimaryLogDraft(), ...data.draft });
      return true;
    } catch {
      setError('Network error while saving sufficiency');
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function lockSufficiency(): Promise<boolean> {
    if (sufficiencyLocked) {
      setSectionId('sizing');
      setScreen('explainer');
      return true;
    }
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(SECTION_API.sufficiency, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ action: 'lock', draft: sufficiencyDraft }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        payload?: PrimaryLogDraft;
      } | null;
      if (!response.ok) {
        setError(data?.error || 'Could not lock sufficiency gate');
        return false;
      }
      if (data?.payload) {
        setSufficiencyDraft({ ...emptyPrimaryLogDraft(), ...data.payload });
      }
      setSufficiencyLocked(true);
      setSectionId('sizing');
      setScreen('explainer');
      return true;
    } catch {
      setError('Network error while locking sufficiency');
      return false;
    } finally {
      setSaving(false);
    }
  }

  function applyBands(bands: AssumptionSliderBand[]) {
    setAssumptionBands(bands);
    setSizingAssumptions((prev) => {
      if (prev) return prev;
      const acv = bands.find((b) => b.key === 'target_acv_usd');
      const capture = bands.find((b) => b.key === 'capture_rate_pct');
      const valueShare = bands.find((b) => b.key === 'value_capture_share_pct');
      if (!acv || !capture || !valueShare) return prev;
      return {
        targetAcvUsd: acv.default,
        captureRatePct: capture.default,
        valueCaptureShareDisplayPct: valueShare.default,
      };
    });
  }

  async function loadSizingBands() {
    try {
      const response = await fetch(SECTION_API.sizing, { credentials: 'same-origin' });
      if (!response.ok) return;
      const data = (await response.json()) as {
        draft?: Phase3Master | null;
        assumptionBands?: AssumptionSliderBand[];
      };
      if (data.assumptionBands?.length) applyBands(data.assumptionBands);
      if (data.draft && 'displayTable' in data.draft) {
        setSizingMaster(data.draft);
      }
    } catch {
      // ignore
    }
  }

  async function computeSizing() {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(SECTION_API.sizing, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          action: 'compute',
          targetAcvUsd: sizingAssumptions?.targetAcvUsd,
          captureRatePct: sizingAssumptions?.captureRatePct,
          valueCaptureSharePct: sizingAssumptions
            ? valueSharePctToFraction(sizingAssumptions.valueCaptureShareDisplayPct)
            : undefined,
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        draft?: Phase3Master;
        assumptionBands?: AssumptionSliderBand[];
      } | null;
      if (!response.ok) {
        setError(data?.error || 'Could not compute sizing');
        return;
      }
      if (data?.assumptionBands?.length) applyBands(data.assumptionBands);
      if (data?.draft) {
        setSizingMaster(data.draft);
        setScreen('report');
      }
    } catch {
      setError('Network error while computing sizing');
    } finally {
      setSaving(false);
    }
  }

  async function lockSizing(): Promise<boolean> {
    if (sizingLocked) {
      router.push('/validation');
      return true;
    }
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(SECTION_API.sizing, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ action: 'lock', draft: sizingMaster }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        payload?: Phase3Master;
      } | null;
      if (!response.ok) {
        setError(data?.error || 'Could not lock Phase 3');
        return false;
      }
      if (data?.payload) setSizingMaster(data.payload);
      setSizingLocked(true);
      setScreen('report');
      return true;
    } catch {
      setError('Network error while locking Phase 3');
      return false;
    } finally {
      setSaving(false);
    }
  }

  function goToSection(id: MarketResearchCmsSectionId) {
    const idx = marketResearchStepper.sections.findIndex((s) => s.id === id);
    if (idx < 0) return;
    if (id === 'secondary' && !scopeLocked) return;
    if (id === 'sufficiency' && !dossierLocked) return;
    if (id === 'sizing' && !sufficiencyLocked) return;
    setSectionId(id);
    setScreen(landingScreenForSection(id, lockedFor(id)));
    setError(null);
  }

  const primaryLabel = (() => {
    if (screen === 'explainer') return 'Next';
    if (sectionId === 'scope' && !scopeLocked) return marketResearchCopy.lockScopeLabel;
    if (sectionId === 'scope' && scopeLocked) return marketResearchCopy.proceedToSecondary;
    if (sectionId === 'secondary') return marketResearchCopy.proceedToSufficiency;
    if (sectionId === 'sufficiency') return marketResearchCopy.proceedToSizing;
    if (sectionId === 'sizing' && sizingLocked) return marketResearchCopy.proceedToValidation;
    return marketResearchCopy.continueLabel;
  })();

  async function onPrimary() {
    if (screen === 'explainer') {
      if (sectionId === 'sizing') {
        setScreen(sizingMaster ? 'report' : 'form');
        if (!sizingMaster) void computeSizing();
        return;
      }
      setScreen('form');
      return;
    }
    if (sectionId === 'scope' && !scopeLocked) {
      await lockCurrentSection();
      return;
    }
    if (sectionId === 'scope' && scopeLocked) {
      setSectionId('secondary');
      setScreen('explainer');
      return;
    }
    if (sectionId === 'secondary' && dossierLocked) {
      setSectionId('sufficiency');
      setScreen('explainer');
      return;
    }
    if (sectionId === 'sufficiency' && sufficiencyLocked) {
      setSectionId('sizing');
      setScreen('explainer');
      return;
    }
    if (sectionId === 'sizing' && sizingLocked) {
      router.push('/validation');
      return;
    }
    setError('Complete the current section actions to continue.');
  }

  React.useEffect(() => {
    if (screen === 'form' && sectionId === 'sufficiency' && dossierLocked && !sufficiencyLocked) {
      if (!(sufficiencyDraft.tasks || []).length && sufficiencyDraft.confidenceBeforePct == null) {
        void initSufficiencyDraft();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- init once when entering form
  }, [screen, sectionId, dossierLocked, sufficiencyLocked]);

  React.useEffect(() => {
    if (
      sufficiencyLocked &&
      sectionId === 'sizing' &&
      (screen === 'form' || screen === 'report' || screen === 'explainer')
    ) {
      if (!assumptionBands.length) void loadSizingBands();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectionId, screen, sufficiencyLocked]);

  if (loadingState) {
    return (
      <Box id={marketResearchIds.page} sx={{ p: 2 }}>
        <Typography color="text.secondary">Loading Market Research…</Typography>
      </Box>
    );
  }

  return (
    <Box id={marketResearchIds.page} sx={{ maxWidth: 880, mx: 'auto', px: { xs: 2, md: 0 }, pb: 8 }}>
      <Stack spacing={1} sx={{ mb: 2 }}>
        <Typography variant="h4" fontWeight={800}>
          {marketResearchStepper.title}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {marketResearchStepper.description}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Market Research · Section {sectionIndex + 1} of {marketResearchStepper.sections.length}
        </Typography>
      </Stack>

      <Stack
        id={marketResearchIds.stepper.root}
        direction="row"
        spacing={1}
        useFlexGap
        flexWrap="wrap"
        sx={{ mb: 3 }}
      >
        {marketResearchStepper.sections.map((step, index) => {
          const done = lockedFor(step.id as MarketResearchCmsSectionId);
          const active = step.id === sectionId;
          return (
            <Button
              key={step.id}
              id={marketResearchIds.stepper.step(step.id)}
              size="small"
              variant={active ? 'contained' : 'outlined'}
              color={done ? 'success' : 'primary'}
              onClick={() => goToSection(step.id as MarketResearchCmsSectionId)}
            >
              {index + 1}. {step.label}
            </Button>
          );
        })}
      </Stack>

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
            pitfalls={explainer.pitfalls}
            successMetric={explainer.successMetric}
            visual={{
              type: explainer.visual.type,
              id: ids.visual,
              ariaLabel: explainer.visual.ariaLabel,
              caption: explainer.visual.caption,
              steps: explainer.visual.steps,
              rules: explainer.visual.rules,
            }}
          />
          <StageStepFooter
            backId={ids.back}
            primaryId={ids.continue}
            primaryLabel={primaryLabel}
            onPrimary={() => void onPrimary()}
            primaryDisabled={saving}
            onBack={
              sectionIndex > 0
                ? () => {
                    const prev = marketResearchStepper.sections[sectionIndex - 1];
                    if (prev) goToSection(prev.id as MarketResearchCmsSectionId);
                  }
                : undefined
            }
          />
        </>
      ) : null}

      {screen === 'form' && sectionId === 'scope' ? (
        <>
          <ScopeSection
            value={scopeDraft}
            locked={scopeLocked}
            onChange={setScopeDraft}
          />
          <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ mt: 3 }}>
            <Button
              id={ids.back}
              variant="outlined"
              onClick={() => {
                void saveDraft({ trackSaving: false });
                setScreen('explainer');
              }}
            >
              Back
            </Button>
            {!scopeLocked ? (
              <Button
                id={ids.continue}
                variant="outlined"
                disabled={saving}
                onClick={() => void saveDraft()}
              >
                {marketResearchCopy.saveDraftLabel}
              </Button>
            ) : null}
            <Button
              id={`${ids.continue}-primary`}
              variant="contained"
              disabled={saving || (!scopeLocked && !(scopeDraft.hypothesisOptions || []).length)}
              onClick={() => void onPrimary()}
            >
              {primaryLabel}
            </Button>
          </Stack>
        </>
      ) : null}

      {screen === 'form' && sectionId === 'secondary' ? (
        <DossierSection
          value={dossierDraft}
          locked={dossierLocked}
          jobStatus={jobStatus}
          jobError={jobError}
          running={researchRunning || saving}
          onRun={() => void runSecondaryResearch()}
          onLock={() => void lockDossier()}
          onBack={() => {
            setSectionId('scope');
            setScreen(scopeLocked ? 'form' : 'explainer');
          }}
        />
      ) : null}

      {screen === 'form' && sectionId === 'sufficiency' ? (
        <SufficiencySection
          value={sufficiencyDraft}
          locked={sufficiencyLocked}
          saving={saving}
          onChange={setSufficiencyDraft}
          onSave={() => void saveSufficiencyDraft()}
          onLock={() => void lockSufficiency()}
          onBack={() => {
            setSectionId('secondary');
            setScreen('form');
          }}
        />
      ) : null}

      {(screen === 'form' || screen === 'report') && sectionId === 'sizing' ? (
        <SizingSection
          value={sizingMaster}
          locked={sizingLocked}
          computing={saving}
          bands={assumptionBands}
          assumptions={sizingAssumptions}
          onAssumptionsChange={setSizingAssumptions}
          onCompute={() => void computeSizing()}
          onLock={() => void lockSizing()}
          onBack={() => {
            if (screen === 'report' && !sizingLocked) {
              setScreen('explainer');
              return;
            }
            setSectionId('sufficiency');
            setScreen('form');
          }}
        />
      ) : null}
    </Box>
  );
}
