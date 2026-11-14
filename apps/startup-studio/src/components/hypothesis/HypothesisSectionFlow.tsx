'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Step from '@mui/material/Step';
import StepButton from '@mui/material/StepButton';
import Stepper from '@mui/material/Stepper';
import Typography from '@mui/material/Typography';
import {
  hypothesisCopy,
  hypothesisExplainers,
  hypothesisIds,
  hypothesisSectionIds,
  hypothesisStepper,
  type HypothesisCmsSectionId,
} from '@/cms/hypothesis';
import { SectionExplainer } from '@/components/dashboard/SectionExplainer';
import { StageStepFooter } from '@/components/dashboard/StageStepFooter';
import {
  emptyFormulationDraft,
  type FormulationDraft,
} from '@/lib/hypothesis/artifacts/formulation-schema';
import {
  emptyLeanCanvasDraft,
  emptyMauryaBlocks,
  type LeanCanvasDraft,
} from '@/lib/hypothesis/artifacts/lean-canvas-schema';
import { emptyRatDraft, type RatDraft } from '@/lib/hypothesis/artifacts/rat-schema';
import type { ExitGateCriterion, Phase5Master } from '@/lib/hypothesis/artifacts/phase5-master-schema';
import type { Phase4IngestPack } from '@/lib/hypothesis/ingest/phase4-ingest';
import { seedBlockAnswersFromBlocks } from '@/lib/hypothesis/canvas/questionnaire-map';
import type { BusinessPathwayId, HypothesisPathwayId } from '@/lib/hypothesis/artifacts/pathways';
import { CanvasReport } from './CanvasReport';
import { FormulationReport } from './FormulationReport';
import { FormulationSection } from './FormulationSection';
import {
  HypothesisBreadcrumbs,
  type HypothesisScreen,
} from './HypothesisBreadcrumbs';
import { LeanCanvasSection } from './LeanCanvasSection';
import { PathwaySelectPanel } from './PathwaySelectPanel';
import { RatReport } from './RatReport';
import { RatSection } from './RatSection';

export type { HypothesisScreen };

function isSectionId(value: string | undefined | null): value is HypothesisCmsSectionId {
  return Boolean(value && (hypothesisSectionIds as readonly string[]).includes(value));
}

export function HypothesisSectionFlow() {
  const router = useRouter();
  const [sectionId, setSectionId] = React.useState<HypothesisCmsSectionId>('formulation');
  const [screen, setScreen] = React.useState<HypothesisScreen>('explainer');

  const [formulationDraft, setFormulationDraft] =
    React.useState<FormulationDraft>(emptyFormulationDraft());
  const [formulationLocked, setFormulationLocked] = React.useState(false);
  const [canvasDraft, setCanvasDraft] = React.useState<LeanCanvasDraft>(emptyLeanCanvasDraft());
  const [canvasLocked, setCanvasLocked] = React.useState(false);
  const [ratDraft, setRatDraft] = React.useState<RatDraft>(emptyRatDraft());
  const [ratLocked, setRatLocked] = React.useState(false);
  const [ratSavedRevision, setRatSavedRevision] = React.useState(0);
  const [ratEditRevision, setRatEditRevision] = React.useState(0);
  const [phase5Master, setPhase5Master] = React.useState<Phase5Master | null>(null);
  const [gatePreview, setGatePreview] = React.useState<ExitGateCriterion[] | undefined>();
  const [ingest, setIngest] = React.useState<Phase4IngestPack | null>(null);

  const [error, setError] = React.useState<string | null>(null);
  const [loadingState, setLoadingState] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [generating, setGenerating] = React.useState(false);

  const sectionIndex = hypothesisStepper.sections.findIndex((s) => s.id === sectionId);
  const ids = hypothesisIds.section(sectionId);
  const explainer = hypothesisExplainers[sectionId];

  const lockedFor = React.useCallback(
    (id: HypothesisCmsSectionId) => {
      if (id === 'formulation') return formulationLocked;
      if (id === 'canvas') return canvasLocked;
      return ratLocked;
    },
    [formulationLocked, canvasLocked, ratLocked],
  );

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch('/api/hypothesis/state', { credentials: 'same-origin' });
        if (!response.ok) return;
        const data = (await response.json()) as {
          hypothesis?: { currentStep?: string; currentScreen?: string };
          ingest?: Phase4IngestPack;
          formulation?: { draft?: FormulationDraft; locked?: boolean };
          canvas?: { draft?: LeanCanvasDraft; locked?: boolean };
          rat?: { draft?: RatDraft; locked?: boolean; master?: Phase5Master | null };
        };
        if (cancelled) return;
        if (data.ingest) setIngest(data.ingest);
        if (data.formulation?.draft) {
          setFormulationDraft({ ...emptyFormulationDraft(), ...data.formulation.draft });
        }
        if (data.formulation?.locked) setFormulationLocked(true);
        if (data.canvas?.draft) {
          const draft = { ...emptyLeanCanvasDraft(), ...data.canvas.draft };
          setCanvasDraft({
            ...draft,
            blockAnswers: draft.blockAnswers || seedBlockAnswersFromBlocks(draft),
          });
        }
        if (data.canvas?.locked) setCanvasLocked(true);
        if (data.rat?.draft) setRatDraft({ ...emptyRatDraft(), ...data.rat.draft });
        if (data.rat?.locked) {
          setRatLocked(true);
          if (data.rat.master) setPhase5Master(data.rat.master);
        }

        const step = data.hypothesis?.currentStep;
        const scr = data.hypothesis?.currentScreen;
        if (isSectionId(step)) {
          setSectionId(step);
          if (scr === 'report' || scr === 'form' || scr === 'explainer' || scr === 'pathway') {
            setScreen(scr === 'pathway' && step === 'rat' ? 'form' : scr);
          } else if (data.formulation?.locked && step === 'formulation') {
            setScreen('report');
          } else if (data.canvas?.locked && step === 'canvas') {
            setScreen('report');
          } else if (data.rat?.locked) {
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

  const canEnter = (id: HypothesisCmsSectionId) => {
    if (id === 'formulation') return true;
    if (id === 'canvas') return formulationLocked;
    return formulationLocked && canvasLocked;
  };

  const goSection = (id: HypothesisCmsSectionId) => {
    if (!canEnter(id)) return;
    setSectionId(id);
    if (lockedFor(id)) setScreen('report');
    else setScreen('explainer');
  };

  const goScreen = (next: HypothesisScreen) => {
    if (lockedFor(sectionId) && (next === 'report' || next === 'form' || next === 'pathway')) {
      setScreen(next === 'pathway' && sectionId === 'rat' ? 'form' : next);
      return;
    }
    setScreen(next);
  };

  const afterExplainer = () => {
    setScreen(sectionId === 'rat' ? 'form' : 'pathway');
  };

  const setHypothesisPathway = (id: HypothesisPathwayId) => {
    if (formulationLocked) return;
    setFormulationDraft((prev) => ({ ...prev, hypothesisPathwayId: id }));
  };

  const setBusinessPathway = (id: BusinessPathwayId) => {
    if (canvasLocked) return;
    setCanvasDraft((prev) => {
      const next: LeanCanvasDraft = { ...prev, businessPathwayId: id };
      if (id === 'B1_lean_canvas_nfx' && !next.b1?.blocks?.length) {
        next.b1 = {
          blocks: emptyMauryaBlocks(),
          moats: next.b1?.moats || { immediate: [], longRun: [] },
        };
      }
      return next;
    });
  };

  const saveDraft = async (opts?: { quiet?: boolean }) => {
    if (!opts?.quiet) {
      setSaving(true);
      setError(null);
    }
    try {
      const path =
        sectionId === 'formulation'
          ? '/api/hypothesis/steps/formulation'
          : sectionId === 'canvas'
            ? '/api/hypothesis/steps/canvas'
            : '/api/hypothesis/steps/rat';
      const body =
        sectionId === 'formulation'
          ? { draft: formulationDraft }
          : sectionId === 'canvas'
            ? { draft: canvasDraft }
            : { draft: ratDraft };
      const response = await fetch(path, {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || 'Save failed');
      }
      if (sectionId === 'rat') setRatSavedRevision((n) => n + 1);
    } catch (e) {
      if (!opts?.quiet) setError(e instanceof Error ? e.message : 'Save failed');
      throw e;
    } finally {
      if (!opts?.quiet) setSaving(false);
    }
  };

  const generate = async () => {
    setGenerating(true);
    setError(null);
    try {
      if (sectionId === 'formulation') {
        const pathway = encodeURIComponent(formulationDraft.hypothesisPathwayId);
        const response = await fetch(`/api/hypothesis/steps/formulation?pathway=${pathway}`, {
          credentials: 'same-origin',
        });
        const data = (await response.json()) as { error?: string; draft?: FormulationDraft };
        if (!response.ok) throw new Error(data.error || 'Generate failed');
        if (data.draft) {
          setFormulationDraft({
            ...emptyFormulationDraft(),
            ...data.draft,
            hypothesisPathwayId: formulationDraft.hypothesisPathwayId,
            phase4GuardrailsAcknowledged:
              data.draft.phase4GuardrailsAcknowledged?.length
                ? data.draft.phase4GuardrailsAcknowledged
                : formulationDraft.phase4GuardrailsAcknowledged,
          });
        }
      } else if (sectionId === 'canvas') {
        const pathway = encodeURIComponent(canvasDraft.businessPathwayId);
        const response = await fetch(`/api/hypothesis/steps/canvas?pathway=${pathway}`, {
          credentials: 'same-origin',
        });
        const data = (await response.json()) as { error?: string; draft?: LeanCanvasDraft };
        if (!response.ok) throw new Error(data.error || 'Generate failed');
        if (data.draft) {
          const draft = {
            ...emptyLeanCanvasDraft(),
            ...data.draft,
            businessPathwayId: canvasDraft.businessPathwayId,
          };
          setCanvasDraft({
            ...draft,
            blockAnswers: seedBlockAnswersFromBlocks(draft),
          });
        }
      } else {
        const response = await fetch('/api/hypothesis/steps/rat', { credentials: 'same-origin' });
        const data = (await response.json()) as {
          error?: string;
          draft?: RatDraft;
          gatePreview?: ExitGateCriterion[];
        };
        if (!response.ok) throw new Error(data.error || 'Generate failed');
        if (data.draft) setRatDraft({ ...emptyRatDraft(), ...data.draft });
        if (data.gatePreview) setGatePreview(data.gatePreview);
        setRatEditRevision((n) => n + 1);
      }
      setScreen('form');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Generate failed');
    } finally {
      setGenerating(false);
    }
  };

  const lockSection = async () => {
    setSaving(true);
    setError(null);
    try {
      await saveDraft({ quiet: true });
      const path =
        sectionId === 'formulation'
          ? '/api/hypothesis/steps/formulation'
          : sectionId === 'canvas'
            ? '/api/hypothesis/steps/canvas'
            : '/api/hypothesis/steps/rat';
      const body =
        sectionId === 'formulation'
          ? { draft: formulationDraft }
          : sectionId === 'canvas'
            ? { draft: canvasDraft }
            : { draft: ratDraft };
      const response = await fetch(path, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await response.json()) as {
        error?: string;
        criteria?: ExitGateCriterion[];
        locked?: Phase5Master;
      };
      if (!response.ok) {
        if (data.criteria) setGatePreview(data.criteria);
        throw new Error(data.error || 'Lock failed');
      }
      if (sectionId === 'formulation') {
        setFormulationLocked(true);
        setScreen('report');
      } else if (sectionId === 'canvas') {
        setCanvasLocked(true);
        setScreen('report');
      } else {
        setRatLocked(true);
        if (data.locked) setPhase5Master(data.locked);
        setScreen('report');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Lock failed');
    } finally {
      setSaving(false);
    }
  };

  if (loadingState) {
    return <Typography color="text.secondary">Loading hypothesis workspace…</Typography>;
  }

  return (
    <Box id={hypothesisIds.page}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2} flexWrap="wrap" gap={1}>
        <Box>
          <Typography variant="h4" fontWeight={800}>
            {hypothesisStepper.title}
          </Typography>
          <Typography color="text.secondary">{hypothesisStepper.description}</Typography>
        </Box>
        <Chip
          label={`Section ${sectionIndex + 1} of ${hypothesisStepper.sections.length} · ${screen}`}
          variant="outlined"
        />
      </Stack>

      <Stepper id={hypothesisIds.stepper.root} nonLinear activeStep={sectionIndex} sx={{ mb: 1.5 }}>
        {hypothesisStepper.sections.map((section) => (
          <Step key={section.id} completed={lockedFor(section.id as HypothesisCmsSectionId)}>
            <StepButton
              id={hypothesisIds.stepper.step(section.id)}
              disabled={!canEnter(section.id as HypothesisCmsSectionId)}
              onClick={() => goSection(section.id as HypothesisCmsSectionId)}
            >
              {section.label}
            </StepButton>
          </Step>
        ))}
      </Stepper>

      <HypothesisBreadcrumbs
        sectionId={sectionId}
        screen={screen}
        locked={lockedFor(sectionId)}
        onNavigate={goScreen}
      />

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
            }}
          />
          <StageStepFooter
            primaryId={ids.continue}
            primaryLabel={
              sectionId === 'rat'
                ? hypothesisCopy.continueLabel
                : hypothesisCopy.continueToPathwayLabel
            }
            onPrimary={afterExplainer}
          />
        </>
      ) : null}

      {screen === 'pathway' && sectionId !== 'rat' ? (
        <Box id={`${ids.form}-pathway`}>
          {sectionId === 'formulation' ? (
            <PathwaySelectPanel
              kind="hypothesis"
              value={formulationDraft.hypothesisPathwayId}
              locked={formulationLocked}
              onChange={setHypothesisPathway}
            />
          ) : (
            <PathwaySelectPanel
              kind="business"
              value={canvasDraft.businessPathwayId}
              locked={canvasLocked}
              onChange={setBusinessPathway}
            />
          )}
          <StageStepFooter
            backId={ids.back}
            primaryId={ids.continue}
            backLabel="Back to explainer"
            onBack={() => setScreen('explainer')}
            primaryLabel={hypothesisCopy.continueToQuestionnaireLabel}
            onPrimary={() => setScreen('form')}
            primaryDisabled={
              sectionId === 'formulation' &&
              formulationDraft.hypothesisPathwayId === 'A4_sequoia_future_back'
            }
          />
        </Box>
      ) : null}

      {screen === 'form' ? (
        <Box id={ids.form}>
          <Stack direction="row" spacing={1.5} mb={2} flexWrap="wrap">
            {!lockedFor(sectionId) ? (
              <Button variant="contained" onClick={() => void generate()} disabled={generating || saving}>
                {generating ? 'Prefilling…' : hypothesisCopy.generateLabel}
              </Button>
            ) : null}
            {!lockedFor(sectionId) ? (
              <Button
                variant="outlined"
                onClick={() => void saveDraft().catch(() => undefined)}
                disabled={saving || generating}
              >
                {saving ? 'Saving…' : hypothesisCopy.saveDraftLabel}
              </Button>
            ) : null}
          </Stack>

          {sectionId === 'formulation' ? (
            <FormulationSection
              value={formulationDraft}
              locked={formulationLocked}
              ingest={ingest}
              onChange={setFormulationDraft}
            />
          ) : null}
          {sectionId === 'canvas' ? (
            <LeanCanvasSection
              value={canvasDraft}
              locked={canvasLocked}
              generating={generating}
              onChange={setCanvasDraft}
              onGenerateBlock={() => void generate()}
            />
          ) : null}
          {sectionId === 'rat' ? (
            <RatSection
              value={ratDraft}
              locked={ratLocked}
              savedRevision={ratSavedRevision}
              editRevision={ratEditRevision}
              gatePreview={gatePreview}
              onChange={setRatDraft}
            />
          ) : null}

          {!lockedFor(sectionId) ? (
            <StageStepFooter
              backId={ids.back}
              primaryId={ids.continue}
              backLabel={sectionId === 'rat' ? 'Back to explainer' : 'Back to pathway'}
              onBack={() => setScreen(sectionId === 'rat' ? 'explainer' : 'pathway')}
              primaryLabel={
                sectionId === 'formulation'
                  ? hypothesisCopy.lockFormulationLabel
                  : sectionId === 'canvas'
                    ? hypothesisCopy.lockCanvasLabel
                    : hypothesisCopy.lockPhase5Label
              }
              onPrimary={() => void lockSection()}
              primaryDisabled={saving || generating}
            />
          ) : (
            <StageStepFooter
              primaryId={ids.continue}
              primaryLabel="View report"
              onPrimary={() => setScreen('report')}
            />
          )}
        </Box>
      ) : null}

      {screen === 'report' ? (
        <Box id={ids.report}>
          {sectionId === 'formulation' ? <FormulationReport draft={formulationDraft} /> : null}
          {sectionId === 'canvas' ? <CanvasReport draft={canvasDraft} /> : null}
          {sectionId === 'rat' ? <RatReport master={phase5Master} draft={ratDraft} /> : null}

          <StageStepFooter
            backId={ids.back}
            primaryId={ids.continue}
            backLabel={lockedFor(sectionId) ? 'Review answers' : 'Back'}
            onBack={() => setScreen(lockedFor(sectionId) ? 'form' : 'explainer')}
            primaryLabel={
              sectionId === 'formulation'
                ? hypothesisCopy.proceedToCanvas
                : sectionId === 'canvas'
                  ? hypothesisCopy.proceedToRat
                  : hypothesisCopy.proceedToPretotyping
            }
            onPrimary={() => {
              if (sectionId === 'formulation') {
                setSectionId('canvas');
                setScreen(canvasLocked ? 'report' : 'explainer');
              } else if (sectionId === 'canvas') {
                setSectionId('rat');
                setScreen(ratLocked ? 'report' : 'explainer');
              } else {
                router.push('/pretotyping');
              }
            }}
          />
        </Box>
      ) : null}
    </Box>
  );
}
