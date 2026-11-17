'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import Step from '@mui/material/Step';
import StepButton from '@mui/material/StepButton';
import Stepper from '@mui/material/Stepper';
import Typography from '@mui/material/Typography';
import {
  mvpCopy,
  mvpExplainers,
  mvpIds,
  mvpSectionIds,
  mvpStepper,
  type MvpCmsSectionId,
} from '@/cms/mvp-scoping';
import { SectionExplainer } from '@/components/dashboard/SectionExplainer';
import { StageStepFooter } from '@/components/dashboard/StageStepFooter';
import {
  emptyPrdDraft,
  emptyStage711Draft,
  emptyStage712Draft,
  emptyStage713Draft,
  recomputeScopeMeter,
  type PrdDraft,
  type Stage711BoundaryDraft,
  type Stage712CandidatesDraft,
  type Stage713ScopeReductionDraft,
} from '@/lib/mvp/artifacts/schemas';
import type { ScopingPathwayId } from '@/lib/mvp/pathways/types';
import { BoundarySection } from './BoundarySection';
import { BudgetMeterChip } from './BudgetMeterChip';
import {
  advanceCandidatesStep,
  candidatesBackStep,
  candidatesPrimaryLabel,
  CandidatesSection,
} from './CandidatesSection';
import { FrameworkExplainerTable } from './FrameworkExplainerTable';
import { MvpBreadcrumbs, type MvpScreen } from './MvpBreadcrumbs';
import { PathwayPicker } from './PathwayPicker';
import {
  advancePrdStep,
  prdBackStep,
  prdPrimaryLabel,
  PrdSection,
} from './PrdSection';
import { RuthlessEditorSection } from './RuthlessEditorSection';

function isSectionId(value: string | undefined | null): value is MvpCmsSectionId {
  return Boolean(value && (mvpSectionIds as readonly string[]).includes(value));
}

function isMvpScreen(value: string | undefined | null): value is MvpScreen {
  return value === 'explainer' || value === 'pathway' || value === 'process' || value === 'report';
}

export function MvpSectionFlow() {
  const [sectionId, setSectionId] = React.useState<MvpCmsSectionId>('boundary');
  const [screen, setScreen] = React.useState<MvpScreen>('explainer');

  const [boundary, setBoundary] = React.useState<Stage711BoundaryDraft>(emptyStage711Draft());
  const [boundaryLocked, setBoundaryLocked] = React.useState(false);
  const [candidates, setCandidates] =
    React.useState<Stage712CandidatesDraft>(emptyStage712Draft());
  const [candidatesLocked, setCandidatesLocked] = React.useState(false);
  const [ruthless, setRuthless] =
    React.useState<Stage713ScopeReductionDraft>(emptyStage713Draft());
  const [ruthlessLocked, setRuthlessLocked] = React.useState(false);
  const [prd, setPrd] = React.useState<PrdDraft>(emptyPrdDraft());
  const [phase71Locked, setPhase71Locked] = React.useState(false);

  const [error, setError] = React.useState<string | null>(null);
  const [loadingState, setLoadingState] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [generating, setGenerating] = React.useState(false);
  const [locking, setLocking] = React.useState(false);

  const sectionIndex = mvpStepper.sections.findIndex((s) => s.id === sectionId);
  const ids = mvpIds.section(sectionId);
  const explainer = mvpExplainers[sectionId];
  const hasPathwayScreen = sectionId === 'boundary';

  const lockedFor = React.useCallback(
    (id: MvpCmsSectionId) => {
      if (id === 'boundary') return boundaryLocked;
      if (id === 'candidates') return candidatesLocked;
      if (id === 'ruthless_editor') return ruthlessLocked;
      if (id === 'prd') return phase71Locked;
      return false;
    },
    [boundaryLocked, candidatesLocked, ruthlessLocked, phase71Locked],
  );

  const meterFeatures =
    ruthless.features.length > 0 ? ruthless.features : candidates.features;
  const meter = recomputeScopeMeter(meterFeatures, {
    buildCapDays: boundary.buildCapDays,
    creditBudget: boundary.creditBudget,
  });

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch('/api/mvp/state', { credentials: 'same-origin' });
        if (!response.ok) return;
        const data = (await response.json()) as {
          mvp?: { currentStep?: string; currentScreen?: string };
          boundary?: { draft?: Stage711BoundaryDraft; locked?: boolean };
          candidates?: { draft?: Stage712CandidatesDraft; locked?: boolean };
          ruthlessEditor?: { draft?: Stage713ScopeReductionDraft; locked?: boolean };
          prd?: { draft?: PrdDraft; locked?: boolean; phase71Locked?: boolean };
        };
        if (cancelled) return;
        if (data.boundary?.draft) setBoundary({ ...emptyStage711Draft(), ...data.boundary.draft });
        if (data.boundary?.locked) setBoundaryLocked(true);
        if (data.candidates?.draft) {
          setCandidates({ ...emptyStage712Draft(), ...data.candidates.draft });
        }
        if (data.candidates?.locked) setCandidatesLocked(true);
        if (data.ruthlessEditor?.draft) {
          setRuthless({ ...emptyStage713Draft(), ...data.ruthlessEditor.draft });
        }
        if (data.ruthlessEditor?.locked) setRuthlessLocked(true);
        if (data.prd?.draft) setPrd({ ...emptyPrdDraft(), ...data.prd.draft });
        if (data.prd?.phase71Locked || data.prd?.locked) setPhase71Locked(true);

        const step = data.mvp?.currentStep;
        const scr = data.mvp?.currentScreen;
        if (isSectionId(step)) {
          setSectionId(step);
          if (isMvpScreen(scr)) {
            if (scr === 'pathway' && step !== 'boundary') {
              setScreen('process');
            } else {
              setScreen(scr);
            }
          } else if (data.boundary?.locked && step === 'boundary') {
            setScreen('report');
          } else if (data.candidates?.locked && step === 'candidates') {
            setScreen('report');
          } else if (data.ruthlessEditor?.locked && step === 'ruthless_editor') {
            setScreen('report');
          } else if ((data.prd?.phase71Locked || data.prd?.locked) && step === 'prd') {
            setScreen('report');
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

  const canOpenSection = (id: MvpCmsSectionId) => {
    const idx = mvpSectionIds.indexOf(id);
    if (idx <= 0) return true;
    const prev = mvpSectionIds[idx - 1];
    return lockedFor(prev);
  };

  const apiFor = (id: MvpCmsSectionId) => {
    if (id === 'boundary') return '/api/mvp/steps/boundary';
    if (id === 'candidates') return '/api/mvp/steps/candidates';
    if (id === 'ruthless_editor') return '/api/mvp/steps/ruthless-editor';
    return '/api/mvp/steps/prd';
  };

  const currentDraft = () => {
    if (sectionId === 'boundary') return boundary;
    if (sectionId === 'candidates') return candidates;
    if (sectionId === 'ruthless_editor') return ruthless;
    return prd;
  };

  const applyDraftResponse = (id: MvpCmsSectionId, draft: unknown) => {
    if (id === 'boundary') setBoundary({ ...emptyStage711Draft(), ...(draft as object) });
    if (id === 'candidates') setCandidates({ ...emptyStage712Draft(), ...(draft as object) });
    if (id === 'ruthless_editor') setRuthless({ ...emptyStage713Draft(), ...(draft as object) });
    if (id === 'prd') setPrd({ ...emptyPrdDraft(), ...(draft as object) });
  };

  const setPathway = (pathwayId: ScopingPathwayId) => {
    setBoundary((prev) => ({
      ...prev,
      pathwayId,
      processStep: 'select_pathway',
    }));
  };

  const persistPathwayChoice = async () => {
    if (boundaryLocked) {
      setScreen('process');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const draft: Stage711BoundaryDraft = {
        ...boundary,
        processStep: 'select_pathway',
      };
      const response = await fetch('/api/mvp/steps/boundary', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError((data as { error?: string }).error || 'Could not save pathway');
        return;
      }
      if ((data as { draft?: unknown }).draft) {
        applyDraftResponse('boundary', (data as { draft: unknown }).draft);
      } else {
        setBoundary(draft);
      }
      setScreen('process');
    } finally {
      setSaving(false);
    }
  };

  const generate = async () => {
    setError(null);
    setGenerating(true);
    try {
      let url = apiFor(sectionId);
      if (sectionId === 'boundary') {
        url += `?pathway=${encodeURIComponent(boundary.pathwayId)}`;
      } else if (sectionId === 'candidates') {
        url += `?pathway=${encodeURIComponent(boundary.pathwayId || candidates.pathwayId)}`;
      }
      const response = await fetch(url, { credentials: 'same-origin' });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError((data as { error?: string }).error || 'Prefill failed');
        return;
      }
      applyDraftResponse(sectionId, (data as { draft?: unknown }).draft);
      setScreen('process');
    } finally {
      setGenerating(false);
    }
  };

  const save = async () => {
    setError(null);
    setSaving(true);
    try {
      const response = await fetch(apiFor(sectionId), {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draft: currentDraft(),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError((data as { error?: string }).error || 'Save failed');
        return;
      }
      applyDraftResponse(sectionId, (data as { draft?: unknown }).draft);
    } finally {
      setSaving(false);
    }
  };

  const lock = async () => {
    setError(null);
    setLocking(true);
    try {
      // Persist draft first, but use the in-memory draft for POST so we don't
      // race React state updates from save().
      const draftSnapshot = currentDraft();
      const saveResponse = await fetch(apiFor(sectionId), {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft: draftSnapshot }),
      });
      const saveData = await saveResponse.json().catch(() => ({}));
      if (!saveResponse.ok) {
        setError((saveData as { error?: string }).error || 'Save failed');
        return;
      }
      if ((saveData as { draft?: unknown }).draft) {
        applyDraftResponse(sectionId, (saveData as { draft: unknown }).draft);
      }

      const response = await fetch(apiFor(sectionId), {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draft: (saveData as { draft?: unknown }).draft || draftSnapshot,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError((data as { error?: string }).error || 'Lock failed');
        return;
      }
      if (sectionId === 'boundary') setBoundaryLocked(true);
      if (sectionId === 'candidates') setCandidatesLocked(true);
      if (sectionId === 'ruthless_editor') setRuthlessLocked(true);
      if (sectionId === 'prd') {
        setPhase71Locked(true);
        // POST returns Phase71 master under `locked` — merge into PrdDraft shape.
        const locked = (data as { locked?: Record<string, unknown> }).locked;
        if (locked) {
          setPrd((prev) => ({
            ...prev,
            ...emptyPrdDraft(),
            processStep: 'lock',
            pathwayId: (locked.pathwayId as PrdDraft['pathwayId']) || prev.pathwayId,
            releaseName: String(locked.releaseName || prev.releaseName),
            beachheadIcpIds: (locked.beachheadIcpIds as string[]) || prev.beachheadIcpIds,
            creditBudget: Number(locked.creditBudget ?? prev.creditBudget),
            buildTimeBoxDays: Number(locked.buildTimeBoxDays ?? prev.buildTimeBoxDays),
            activationGoals: (locked.activationGoals as string[]) || prev.activationGoals,
            retentionGoals: (locked.retentionGoals as string[]) || prev.retentionGoals,
            explicitNonGoals: (locked.explicitNonGoals as string[]) || prev.explicitNonGoals,
            journeys: (locked.journeys as PrdDraft['journeys']) || prev.journeys,
            features: (locked.features as PrdDraft['features']) || prev.features,
            nfr: (locked.nfr as PrdDraft['nfr']) || prev.nfr,
            executiveMemoMarkdown:
              (locked.executiveMemoMarkdown as string | undefined) || prev.executiveMemoMarkdown,
            prdMarkdown: (locked.prdMarkdown as string | undefined) || prev.prdMarkdown,
          }));
        }
      } else {
        const lockedPayload =
          (data as { locked?: unknown }).locked || (data as { draft?: unknown }).draft;
        if (lockedPayload) applyDraftResponse(sectionId, lockedPayload);
      }
      setScreen('report');
      window.dispatchEvent(new Event('launchos:stage-progress-changed'));
    } finally {
      setLocking(false);
    }
  };

  const afterExplainer = () => {
    setError(null);
    if (hasPathwayScreen) {
      setScreen('pathway');
      return;
    }
    setScreen('process');
  };

  const busy = generating || saving || locking;

  // If a section is already locked but we're still on process (e.g. remount race),
  // jump to the outcome report so founders aren't stuck on a disabled Lock CTA.
  React.useEffect(() => {
    if (loadingState) return;
    if (screen !== 'process') return;
    if (!lockedFor(sectionId)) return;
    setScreen('report');
  }, [loadingState, screen, sectionId, lockedFor]);

  if (loadingState) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box id={mvpIds.page} sx={{ maxWidth: 1100, mx: 'auto', px: { xs: 2, md: 3 }, py: 3 }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        alignItems={{ sm: 'center' }}
        justifyContent="space-between"
        sx={{ mb: 2 }}
      >
        <Stack spacing={0.5}>
          <Typography variant="h4" fontWeight={800}>
            {mvpCopy.pageTitle}
          </Typography>
          <Typography color="text.secondary">{mvpStepper.description}</Typography>
        </Stack>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Chip
            size="small"
            label={mvpCopy.progressChip(sectionIndex + 1, mvpStepper.sections.length)}
          />
          <BudgetMeterChip
            mustDays={meter.mustHaveSoftwareDays}
            capDays={meter.effectiveCapDays}
            mustCredits={meter.mustHaveSoftwareCredits}
            creditBudget={meter.effectiveCreditBudget}
            withinCap={meter.withinCap}
          />
        </Stack>
      </Stack>

      <Stepper id={mvpIds.stepper.root} nonLinear activeStep={sectionIndex} sx={{ mb: 3 }}>
        {mvpStepper.sections.map((section) => {
          const id = section.id as MvpCmsSectionId;
          const done = lockedFor(id);
          const enabled = canOpenSection(id);
          return (
            <Step key={section.id} completed={done} disabled={!enabled}>
              <StepButton
                id={mvpIds.stepper.step(section.id)}
                onClick={() => {
                  if (!enabled) return;
                  setSectionId(id);
                  setScreen(done ? 'report' : 'explainer');
                  setError(null);
                }}
              >
                {section.label}
              </StepButton>
            </Step>
          );
        })}
      </Stepper>

      <MvpBreadcrumbs
        sectionId={sectionId}
        screen={screen}
        locked={lockedFor(sectionId)}
        processStep={
          sectionId === 'candidates'
            ? candidates.processStep
            : sectionId === 'prd'
              ? prd.processStep
              : undefined
        }
        onNavigate={(next, nextProcessStep) => {
          if (next === 'pathway' && sectionId !== 'boundary') {
            setScreen('process');
            return;
          }
          if (next === 'process' && nextProcessStep) {
            if (sectionId === 'candidates') {
              setCandidates((prev) => ({
                ...prev,
                processStep:
                  nextProcessStep === 'shortlist_features'
                    ? 'shortlist_features'
                    : 'draft_journeys',
              }));
            }
            if (sectionId === 'prd') {
              setPrd((prev) => ({
                ...prev,
                processStep:
                  nextProcessStep === 'approve_features'
                    ? 'approve_features'
                    : 'release_goals',
              }));
            }
          }
          setScreen(next);
        }}
      />

      {error ? (
        <Alert id={ids.error} severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : null}

      {screen === 'explainer' ? (
        <Box id={ids.explainer}>
          <SectionExplainer
            id={ids.explainer}
            title={explainer.title}
            whyItMatters={explainer.whyItMatters}
            methodName={explainer.methodName}
            methodBlurb={explainer.methodBlurb}
            example={explainer.example}
            pitfalls={[...explainer.pitfalls]}
            successMetric={explainer.successMetric}
            visual={{
              type: explainer.visual.type,
              id: ids.visual,
              ariaLabel: explainer.visual.ariaLabel,
              caption: explainer.visual.caption,
              steps: explainer.visual.steps ? [...explainer.visual.steps] : undefined,
            }}
          />
          {sectionId === 'boundary' ? <FrameworkExplainerTable /> : null}
          <StageStepFooter
            primaryId={ids.continue}
            primaryLabel={
              hasPathwayScreen ? mvpCopy.continueToPathway : mvpCopy.continueToProcess
            }
            primaryDisabled={busy}
            onPrimary={afterExplainer}
          />
        </Box>
      ) : null}

      {screen === 'pathway' && hasPathwayScreen ? (
        <Box id={`${ids.form}-pathway`}>
          <PathwayPicker
            value={boundary.pathwayId}
            locked={boundaryLocked}
            onChange={setPathway}
          />
          <StageStepFooter
            backId={ids.back}
            primaryId={ids.continue}
            backLabel={mvpCopy.backToExplainer}
            onBack={() => setScreen('explainer')}
            primaryLabel={mvpCopy.continueToQuestionnaire}
            primaryDisabled={busy}
            onPrimary={() => void persistPathwayChoice()}
          />
        </Box>
      ) : null}

      {screen === 'process' ? (
        <Box id={ids.form}>
          {!lockedFor(sectionId) ? (
            <Stack spacing={1} sx={{ mb: 2 }}>
              <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
                <Button
                  variant="contained"
                  onClick={() => void generate()}
                  disabled={busy}
                >
                  {generating ? mvpCopy.generating : mvpCopy.generate}
                </Button>
                <Button
                  variant="outlined"
                  onClick={() => void save()}
                  disabled={busy}
                >
                  {saving ? 'Saving…' : mvpCopy.save}
                </Button>
              </Stack>
              <Typography variant="body2" color="text.secondary">
                {mvpCopy.prefillHint}
              </Typography>
            </Stack>
          ) : null}

          {sectionId === 'boundary' ? (
            <BoundarySection
              draft={boundary}
              locked={boundaryLocked}
              onChange={setBoundary}
            />
          ) : null}
          {sectionId === 'candidates' ? (
            <CandidatesSection
              draft={candidates}
              locked={candidatesLocked}
              onChange={setCandidates}
            />
          ) : null}
          {sectionId === 'ruthless_editor' ? (
            <RuthlessEditorSection
              draft={ruthless}
              locked={ruthlessLocked}
              onChange={setRuthless}
            />
          ) : null}
          {sectionId === 'prd' ? (
            <PrdSection draft={prd} locked={phase71Locked} onChange={setPrd} />
          ) : null}

          <StageStepFooter
            backId={ids.back}
            primaryId={ids.continue}
            backLabel={
              sectionId === 'candidates' &&
              candidates.processStep === 'shortlist_features'
                ? 'Back to journeys'
                : sectionId === 'prd' &&
                    (prd.processStep === 'approve_features' ||
                      prd.processStep === 'validate' ||
                      prd.processStep === 'lock')
                  ? 'Back to release goals'
                  : hasPathwayScreen
                    ? mvpCopy.backToPathway
                    : mvpCopy.backToExplainer
            }
            primaryLabel={
              sectionId === 'candidates'
                ? candidatesPrimaryLabel(candidates, candidatesLocked)
                : sectionId === 'prd'
                  ? prdPrimaryLabel(prd, phase71Locked)
                  : lockedFor(sectionId)
                    ? 'View outcome'
                    : mvpCopy.lockSection
            }
            primaryDisabled={busy}
            onBack={() => {
              if (lockedFor(sectionId)) {
                setScreen('report');
                return;
              }
              if (sectionId === 'candidates') {
                const back = candidatesBackStep(candidates);
                if (back === 'explainer') {
                  setScreen('explainer');
                  return;
                }
                setCandidates(back);
                return;
              }
              if (sectionId === 'prd') {
                const back = prdBackStep(prd);
                if (back === 'explainer') {
                  setScreen('explainer');
                  return;
                }
                setPrd(back);
                return;
              }
              setScreen(hasPathwayScreen ? 'pathway' : 'explainer');
            }}
            onPrimary={() => {
              if (lockedFor(sectionId)) {
                setScreen('report');
                return;
              }
              if (sectionId === 'candidates') {
                const next = advanceCandidatesStep(candidates);
                if (next === 'lock') {
                  // fall through to lock()
                } else if ('blocked' in next) {
                  setError(next.blocked);
                  return;
                } else {
                  setCandidates(next);
                  void (async () => {
                    setSaving(true);
                    try {
                      await fetch('/api/mvp/steps/candidates', {
                        method: 'PUT',
                        credentials: 'same-origin',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ draft: next }),
                      });
                    } finally {
                      setSaving(false);
                    }
                  })();
                  return;
                }
              }
              if (sectionId === 'prd') {
                const next = advancePrdStep(prd);
                if (next !== 'lock') {
                  setPrd(next);
                  void (async () => {
                    setSaving(true);
                    try {
                      await fetch('/api/mvp/steps/prd', {
                        method: 'PUT',
                        credentials: 'same-origin',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ draft: next }),
                      });
                    } finally {
                      setSaving(false);
                    }
                  })();
                  return;
                }
              }
              void lock();
            }}
          />
        </Box>
      ) : null}

      {screen === 'report' ? (
        <Box id={ids.report}>
          <Alert severity={phase71Locked && sectionId === 'prd' ? 'success' : 'info'} sx={{ mb: 2 }}>
            {sectionId === 'prd' && phase71Locked
              ? 'Phase 7.1 MVP Scoping locked. Soft Launch gateway unlocked. IDE Start build remains explicit.'
              : `${mvpStepper.sections[sectionIndex]?.label || 'Section'} locked.`}
          </Alert>
          {sectionId === 'boundary' ? (
            <Stack spacing={1} sx={{ mb: 2 }}>
              <Typography>
                Pathway: <strong>{boundary.pathwayId}</strong>
              </Typography>
              <Typography>Wedge: {boundary.wedgeStatement}</Typography>
              <Typography>
                Budget: {boundary.creditBudget} credits ≈ {boundary.buildCapDays} days
              </Typography>
            </Stack>
          ) : null}
          {sectionId === 'candidates' ? (
            <CandidatesSection draft={candidates} locked outcomeView />
          ) : null}
          {sectionId === 'ruthless_editor' ? (
            <RuthlessEditorSection draft={ruthless} locked outcomeView />
          ) : null}
          {sectionId === 'prd' ? <PrdSection draft={prd} locked outcomeView /> : null}
          <StageStepFooter
            backId={ids.back}
            primaryId={ids.continue}
            backLabel="Back to process"
            primaryLabel={
              sectionIndex < mvpStepper.sections.length - 1
                ? mvpCopy.continueToSection(
                    mvpStepper.sections[sectionIndex + 1]?.label || 'next',
                  )
                : 'Done'
            }
            onBack={() => setScreen('process')}
            onPrimary={() => {
              if (sectionIndex < mvpStepper.sections.length - 1) {
                const next = mvpSectionIds[sectionIndex + 1];
                if (next && canOpenSection(next)) {
                  setSectionId(next);
                  setScreen('explainer');
                }
              }
            }}
            primaryDisabled={
              sectionIndex >= mvpStepper.sections.length - 1
                ? false
                : !canOpenSection(mvpSectionIds[sectionIndex + 1])
            }
          />
        </Box>
      ) : null}
    </Box>
  );
}
