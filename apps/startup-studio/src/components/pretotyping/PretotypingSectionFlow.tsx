'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Step from '@mui/material/Step';
import StepButton from '@mui/material/StepButton';
import Stepper from '@mui/material/Stepper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { useRouter } from 'next/navigation';
import {
  acceleratorFrameworkRows,
  powerPortfolioRows,
  pretotypingCopy,
  pretotypingExplainers,
  pretotypingIds,
  pretotypingSectionIds,
  pretotypingStepper,
  type PretotypingCmsSectionId,
} from '@/cms/pretotyping';
import { SectionExplainer } from '@/components/dashboard/SectionExplainer';
import { StageStepFooter } from '@/components/dashboard/StageStepFooter';
import {
  emptyStage61Draft,
  type Stage61Draft,
} from '@/lib/pretotyping/artifacts/icp-schemas';
import {
  emptyStage62Draft,
  type Stage62Draft,
} from '@/lib/pretotyping/artifacts/landing-experiment-schema';
import {
  emptyStage63CopyDraft,
  emptyStage63DeployDraft,
  type Stage63CopyDraft,
  type Stage63DeployDraft,
} from '@/lib/pretotyping/artifacts/painted-door-schemas';
import type { FunnelArmAggregate } from '@/lib/pretotyping/painted-door/funnel';
import { IcpRefinementReport } from './IcpRefinementReport';
import { IcpRefinementSection } from './IcpRefinementSection';
import { LandingExperimentReport } from './LandingExperimentReport';
import { LandingExperimentSection } from './LandingExperimentSection';
import { PaintedDoorReport } from './PaintedDoorReport';
import { PaintedDoorSection } from './PaintedDoorSection';
import {
  PretotypingBreadcrumbs,
  type PretotypingScreen,
} from './PretotypingBreadcrumbs';

function isSectionId(value: string | undefined | null): value is PretotypingCmsSectionId {
  return Boolean(value && (pretotypingSectionIds as readonly string[]).includes(value));
}

export function PretotypingSectionFlow() {
  const router = useRouter();
  const [sectionId, setSectionId] =
    React.useState<PretotypingCmsSectionId>('icp_refinement');
  const [screen, setScreen] = React.useState<PretotypingScreen>('explainer');

  const [stage61, setStage61] = React.useState<Stage61Draft>(emptyStage61Draft());
  const [stage61Locked, setStage61Locked] = React.useState(false);
  const [stage62, setStage62] = React.useState<Stage62Draft>(emptyStage62Draft());
  const [stage62Locked, setStage62Locked] = React.useState(false);
  const [expSavedRevision, setExpSavedRevision] = React.useState(0);
  const [expEditRevision, setExpEditRevision] = React.useState(0);
  const [stage63Copy, setStage63Copy] =
    React.useState<Stage63CopyDraft>(emptyStage63CopyDraft());
  const [stage63Deploy, setStage63Deploy] =
    React.useState<Stage63DeployDraft>(emptyStage63DeployDraft());
  const [phase6Locked, setPhase6Locked] = React.useState(false);
  const [funnelArms, setFunnelArms] = React.useState<FunnelArmAggregate[]>([]);

  const [error, setError] = React.useState<string | null>(null);
  const [loadingState, setLoadingState] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [generating, setGenerating] = React.useState(false);
  const [building, setBuilding] = React.useState(false);
  const [approving, setApproving] = React.useState(false);
  const [funnelRefreshing, setFunnelRefreshing] = React.useState(false);
  const [lockingPhase6, setLockingPhase6] = React.useState(false);

  const sectionIndex = pretotypingStepper.sections.findIndex((s) => s.id === sectionId);
  const ids = pretotypingIds.section(sectionId);
  const explainer = pretotypingExplainers[sectionId];

  const lockedFor = React.useCallback(
    (id: PretotypingCmsSectionId) => {
      if (id === 'icp_refinement') return stage61Locked;
      if (id === 'landing_experiment') return stage62Locked;
      if (id === 'painted_door') return phase6Locked;
      return false;
    },
    [stage61Locked, stage62Locked, phase6Locked],
  );

  const qualitativeCount = stage63Copy.qualitativeFollowUps.length;
  const paintedDoorBusy =
    generating || saving || building || approving || funnelRefreshing || lockingPhase6;

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch('/api/pretotyping/state', { credentials: 'same-origin' });
        if (!response.ok) return;
        const data = (await response.json()) as {
          pretotyping?: { currentStep?: string; currentScreen?: string };
          icpRefinement?: { draft?: Stage61Draft; locked?: boolean };
          landingExperiment?: { draft?: Stage62Draft; locked?: boolean };
          paintedDoor?: {
            draft?: Stage63CopyDraft;
            deploy?: Stage63DeployDraft;
            locked?: boolean;
            phase6Locked?: boolean;
          };
        };
        if (cancelled) return;
        if (data.icpRefinement?.draft) {
          setStage61({ ...emptyStage61Draft(), ...data.icpRefinement.draft });
        }
        if (data.icpRefinement?.locked) setStage61Locked(true);
        if (data.landingExperiment?.draft) {
          setStage62({ ...emptyStage62Draft(), ...data.landingExperiment.draft });
        }
        if (data.landingExperiment?.locked) setStage62Locked(true);
        if (data.paintedDoor?.draft) {
          setStage63Copy({ ...emptyStage63CopyDraft(), ...data.paintedDoor.draft });
        }
        if (data.paintedDoor?.deploy) {
          setStage63Deploy({ ...emptyStage63DeployDraft(), ...data.paintedDoor.deploy });
        }
        if (data.paintedDoor?.phase6Locked) setPhase6Locked(true);

        const step = data.pretotyping?.currentStep;
        const scr = data.pretotyping?.currentScreen;
        if (isSectionId(step)) {
          setSectionId(step);
          if (scr === 'report' || scr === 'process' || scr === 'explainer') {
            setScreen(scr);
          } else if (data.icpRefinement?.locked && step === 'icp_refinement') {
            setScreen('report');
          } else if (data.landingExperiment?.locked && step === 'landing_experiment') {
            setScreen('report');
          } else if (data.paintedDoor?.phase6Locked && step === 'painted_door') {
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

  const refreshFunnel = React.useCallback(async () => {
    setFunnelRefreshing(true);
    try {
      const response = await fetch('/api/pretotyping/steps/painted-door/funnel', {
        credentials: 'same-origin',
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        arms?: FunnelArmAggregate[];
      };
      if (!response.ok) throw new Error(data.error || 'Funnel refresh failed');
      if (data.arms) setFunnelArms(data.arms);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Funnel refresh failed');
    } finally {
      setFunnelRefreshing(false);
    }
  }, []);

  const refreshDeployStatus = React.useCallback(async () => {
    try {
      const response = await fetch('/api/pretotyping/steps/painted-door/deploy-status', {
        credentials: 'same-origin',
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        deploy?: Stage63DeployDraft;
      };
      if (!response.ok) throw new Error(data.error || 'Deploy status failed');
      if (data.deploy) setStage63Deploy({ ...emptyStage63DeployDraft(), ...data.deploy });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Deploy status failed');
    }
  }, []);

  React.useEffect(() => {
    if (loadingState) return;
    if (stage63Copy.processStep === 'measure') {
      void refreshFunnel();
    }
  }, [loadingState, stage63Copy.processStep, refreshFunnel]);

  React.useEffect(() => {
    if (sectionId === 'painted_door' && screen === 'process') {
      void refreshDeployStatus();
    }
  }, [sectionId, screen, refreshDeployStatus]);

  React.useEffect(() => {
    if (sectionId === 'painted_door' && screen === 'report') {
      void refreshFunnel();
    }
  }, [sectionId, screen, refreshFunnel]);

  const goSection = (id: PretotypingCmsSectionId) => {
    if (id === 'landing_experiment' && !stage61Locked) return;
    if (id === 'painted_door' && !stage62Locked) return;
    setSectionId(id);
    if (lockedFor(id)) setScreen('report');
    else setScreen('explainer');
  };

  const goScreen = (next: PretotypingScreen) => {
    setScreen(next);
  };

  const saveStage63Copy = async () => {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/pretotyping/steps/painted-door/copy', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft: stage63Copy }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        draft?: Stage63CopyDraft;
      };
      if (!response.ok) throw new Error(data.error || 'Save failed');
      if (data.draft) setStage63Copy({ ...emptyStage63CopyDraft(), ...data.draft });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const generatePaintedDoorCopy = async () => {
    setGenerating(true);
    setError(null);
    try {
      const response = await fetch('/api/pretotyping/steps/painted-door/copy', {
        credentials: 'same-origin',
      });
      const data = (await response.json()) as { error?: string; draft?: Stage63CopyDraft };
      if (!response.ok) throw new Error(data.error || 'Generate failed');
      if (data.draft) setStage63Copy({ ...emptyStage63CopyDraft(), ...data.draft });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Generate failed');
    } finally {
      setGenerating(false);
    }
  };

  const approvePaintedDoorCopy = async () => {
    setApproving(true);
    setError(null);
    try {
      const response = await fetch('/api/pretotyping/steps/painted-door/copy', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft: stage63Copy }),
      });
      const data = (await response.json()) as { error?: string; draft?: Stage63CopyDraft };
      if (!response.ok) throw new Error(data.error || 'Approve failed');
      if (data.draft) setStage63Copy({ ...emptyStage63CopyDraft(), ...data.draft });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Approve failed');
    } finally {
      setApproving(false);
    }
  };

  const buildPaintedDoorLanding = async () => {
    setBuilding(true);
    setError(null);
    try {
      const response = await fetch('/api/pretotyping/steps/painted-door/build', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      });
      const raw = await response.text();
      let data: {
        error?: string;
        deploy?: Stage63DeployDraft;
        draft?: Stage63CopyDraft;
        warning?: string | null;
      } = {};
      try {
        data = raw.trim() ? (JSON.parse(raw) as typeof data) : {};
      } catch {
        throw new Error(
          `Publish failed (${response.status}): server returned a non-JSON page. Redeploy LaunchOS with the painted-door build API, or check Cloud Run logs.`,
        );
      }
      if (!response.ok) throw new Error(data.error || 'Build failed');
      if (data.deploy) setStage63Deploy({ ...emptyStage63DeployDraft(), ...data.deploy });
      if (data.draft) {
        setStage63Copy({ ...emptyStage63CopyDraft(), ...data.draft });
      } else {
        setStage63Copy((prev) => ({ ...prev, processStep: 'build_publish' }));
      }
      if (data.warning) setError(data.warning);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Build failed');
    } finally {
      setBuilding(false);
    }
  };

  const lockPhase6 = async () => {
    setLockingPhase6(true);
    setError(null);
    try {
      const incomplete = stage63Copy.qualitativeFollowUps.findIndex(
        (fu) =>
          !fu.expId?.trim() ||
          !fu.contactEmail?.trim() ||
          !fu.contactedAt?.trim() ||
          !fu.notes?.trim(),
      );
      if (incomplete >= 0 && !stage63Copy.sampleGateBypass) {
        throw new Error(
          `Follow-up ${incomplete + 1}: fill EXP, contact, date, and notes before locking (or enable demo bypass).`,
        );
      }
      if (stage63Copy.qualitativeFollowUps.length < 3 && !stage63Copy.sampleGateBypass) {
        throw new Error('Log at least 3 qualitative follow-ups (or enable demo bypass).');
      }
      const response = await fetch('/api/pretotyping/steps/painted-door/lock', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draft: { ...stage63Copy, processStep: 'measure' },
          sampleGateBypass: stage63Copy.sampleGateBypass,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        mvpUnlocked?: boolean;
      };
      if (!response.ok) throw new Error(data.error || 'Lock failed');
      await refreshFunnel();
      setPhase6Locked(true);
      setScreen('report');
      // Refresh dashboard layout + nav so MVP Scoping & PRD unlocks immediately.
      window.dispatchEvent(new Event('launchos:stage-progress-changed'));
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Lock failed');
    } finally {
      setLockingPhase6(false);
    }
  };

  const saveDraft = async () => {
    setSaving(true);
    setError(null);
    try {
      const path =
        sectionId === 'icp_refinement'
          ? '/api/pretotyping/steps/icp-refinement'
          : '/api/pretotyping/steps/landing-experiment';
      const body =
        sectionId === 'icp_refinement' ? { draft: stage61 } : { draft: stage62 };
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
      if (sectionId === 'landing_experiment') setExpSavedRevision((n) => n + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const generate = async (mode?: 'hypotheses') => {
    setGenerating(true);
    setError(null);
    try {
      if (sectionId === 'icp_refinement') {
        // Persist Final K / Format B before generate — otherwise the API only sees
        // the last saved matrix and rejects hypothesis generation.
        if (mode === 'hypotheses') {
          const saveResponse = await fetch('/api/pretotyping/steps/icp-refinement', {
            method: 'PUT',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ draft: stage61 }),
          });
          if (!saveResponse.ok) {
            const data = (await saveResponse.json().catch(() => ({}))) as { error?: string };
            throw new Error(data.error || 'Save failed before generating hypotheses');
          }
        }
        const qs = mode === 'hypotheses' ? '?mode=hypotheses' : '';
        const response = await fetch(`/api/pretotyping/steps/icp-refinement${qs}`, {
          credentials: 'same-origin',
        });
        const data = (await response.json()) as { error?: string; draft?: Stage61Draft };
        if (!response.ok) throw new Error(data.error || 'Generate failed');
        if (data.draft) setStage61({ ...emptyStage61Draft(), ...data.draft });
      } else if (sectionId === 'landing_experiment') {
        const response = await fetch('/api/pretotyping/steps/landing-experiment', {
          credentials: 'same-origin',
        });
        const data = (await response.json()) as { error?: string; draft?: Stage62Draft };
        if (!response.ok) throw new Error(data.error || 'Generate failed');
        if (data.draft) {
          setStage62({ ...emptyStage62Draft(), ...data.draft });
          setExpEditRevision((n) => n + 1);
        }
      }
      setScreen('process');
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
      const path =
        sectionId === 'icp_refinement'
          ? '/api/pretotyping/steps/icp-refinement'
          : '/api/pretotyping/steps/landing-experiment';
      const body =
        sectionId === 'icp_refinement' ? { draft: stage61 } : { draft: stage62 };
      const response = await fetch(path, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await response.json()) as {
        error?: string;
        draft?: Stage61Draft | Stage62Draft;
      };
      if (!response.ok) throw new Error(data.error || 'Lock failed');
      if (sectionId === 'icp_refinement') {
        if (data.draft) setStage61({ ...emptyStage61Draft(), ...(data.draft as Stage61Draft) });
        setStage61Locked(true);
        setScreen('report');
      } else {
        if (data.draft) setStage62({ ...emptyStage62Draft(), ...(data.draft as Stage62Draft) });
        setStage62Locked(true);
        setScreen('report');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Lock failed');
    } finally {
      setSaving(false);
    }
  };

  if (loadingState) {
    return <Typography color="text.secondary">Loading pretotyping…</Typography>;
  }

  return (
    <Box id={pretotypingIds.page}>
      <Stack direction="row" spacing={1} alignItems="center" mb={1} flexWrap="wrap">
        <Typography variant="h4" fontWeight={800}>
          {pretotypingStepper.title}
        </Typography>
        <Chip
          size="small"
          label={`Section ${sectionIndex + 1} of ${pretotypingStepper.sections.length}`}
        />
      </Stack>
      <Typography color="text.secondary" mb={2}>
        {pretotypingStepper.description}
      </Typography>

      <Stepper
        id={pretotypingIds.stepper.root}
        nonLinear
        activeStep={sectionIndex}
        sx={{ mb: 3 }}
      >
        {pretotypingStepper.sections.map((section) => (
          <Step
            key={section.id}
            completed={lockedFor(section.id as PretotypingCmsSectionId)}
          >
            <StepButton
              id={pretotypingIds.stepper.step(section.id)}
              onClick={() => goSection(section.id as PretotypingCmsSectionId)}
              disabled={
                (section.id === 'landing_experiment' && !stage61Locked) ||
                (section.id === 'painted_door' && !stage62Locked)
              }
            >
              {section.label}
            </StepButton>
          </Step>
        ))}
      </Stepper>

      <PretotypingBreadcrumbs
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

          {sectionId === 'icp_refinement' ? (
            <Paper variant="outlined" sx={{ p: 2, mt: 2 }}>
              <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                Accelerator frameworks & high-signal ICP design
              </Typography>
              <TableContainer sx={{ overflowX: 'auto' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Accelerator / method</TableCell>
                      <TableCell>Core principle</TableCell>
                      <TableCell>What LaunchOS forces</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {acceleratorFrameworkRows.map((row) => (
                      <TableRow key={row.name}>
                        <TableCell sx={{ fontWeight: 700, verticalAlign: 'top' }}>
                          {row.name}
                        </TableCell>
                        <TableCell sx={{ verticalAlign: 'top' }}>{row.principle}</TableCell>
                        <TableCell sx={{ verticalAlign: 'top' }}>{row.directive}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
              <Alert severity="info" sx={{ mt: 2 }}>
                Why K=2–3: under a ~500-visitor sprint, three arms keep &gt;92% power on 12% vs 6%;
                six or nine arms underpower and can kill good ICPs via noise.
              </Alert>
            </Paper>
          ) : null}

          {sectionId === 'landing_experiment' ? (
            <Paper variant="outlined" sx={{ p: 2, mt: 2 }}>
              <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                Portfolio power at ~500 total visitors
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>K</TableCell>
                      <TableCell>Visitors / arm</TableCell>
                      <TableCell>Power (12% vs 6%)</TableCell>
                      <TableCell>Decision rule</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {powerPortfolioRows.map((row) => (
                      <TableRow key={row.k}>
                        <TableCell>{row.k}</TableCell>
                        <TableCell>{row.visitors}</TableCell>
                        <TableCell>{row.power}</TableCell>
                        <TableCell>{row.rule}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          ) : null}

          <StageStepFooter
            primaryId={ids.continue}
            primaryLabel={pretotypingCopy.continueLabel}
            onPrimary={() => setScreen('process')}
          />
        </>
      ) : null}

      {screen === 'process' && sectionId !== 'painted_door' ? (
        <Box id={ids.form}>
          <Stack direction="row" spacing={1.5} mb={2} flexWrap="wrap">
            {!lockedFor(sectionId) ? (
              <Button
                variant="contained"
                onClick={() => void generate()}
                disabled={generating || saving}
              >
                {generating
                  ? 'Prefilling…'
                  : sectionId === 'icp_refinement'
                    ? pretotypingCopy.generateLabel
                    : pretotypingCopy.generateExperimentsLabel}
              </Button>
            ) : null}
            {sectionId === 'icp_refinement' && !stage61Locked ? (
              <Button
                variant="outlined"
                onClick={() => void generate('hypotheses')}
                disabled={generating || saving}
              >
                {pretotypingCopy.generateHypothesesLabel}
              </Button>
            ) : null}
            {!lockedFor(sectionId) ? (
              <Button
                variant="outlined"
                onClick={() => void saveDraft()}
                disabled={saving || generating}
              >
                {saving ? 'Saving…' : pretotypingCopy.saveDraftLabel}
              </Button>
            ) : null}
          </Stack>

          {sectionId === 'icp_refinement' ? (
            <IcpRefinementSection
              value={stage61}
              locked={stage61Locked}
              onChange={setStage61}
            />
          ) : null}
          {sectionId === 'landing_experiment' ? (
            <LandingExperimentSection
              value={stage62}
              locked={stage62Locked}
              savedRevision={expSavedRevision}
              editRevision={expEditRevision}
              onChange={setStage62}
            />
          ) : null}

          {!lockedFor(sectionId) ? (
            <StageStepFooter
              backId={ids.back}
              primaryId={ids.continue}
              backLabel="Back to explainer"
              onBack={() => setScreen('explainer')}
              primaryLabel={
                sectionId === 'icp_refinement'
                  ? pretotypingCopy.lockStage61Label
                  : pretotypingCopy.lockStage62Label
              }
              onPrimary={() => void lockSection()}
              primaryDisabled={saving || generating}
            />
          ) : (
            <StageStepFooter
              backId={ids.back}
              primaryId={ids.continue}
              backLabel="Back"
              onBack={() => setScreen('explainer')}
              primaryLabel="View outcome"
              onPrimary={() => setScreen('report')}
            />
          )}
        </Box>
      ) : null}

      {screen === 'process' && sectionId === 'painted_door' ? (
        <Box id={ids.form}>
          <PaintedDoorSection
            value={stage63Copy}
            deploy={stage63Deploy}
            funnelArms={funnelArms}
            qualitativeCount={qualitativeCount}
            locked={phase6Locked}
            onChange={setStage63Copy}
            onGenerateCopy={() => void generatePaintedDoorCopy()}
            onApproveCopy={() => void approvePaintedDoorCopy()}
            onBuild={() => void buildPaintedDoorLanding()}
            onRefreshFunnel={() => void refreshFunnel()}
            onContinueToOutcome={() => setScreen('report')}
            busy={paintedDoorBusy}
          />

          {!phase6Locked ? (
            <Box
              component="footer"
              sx={{
                position: 'sticky',
                bottom: 0,
                mt: 4,
                pt: 2,
                pb: 1,
                bgcolor: 'background.paper',
                borderTop: '1px solid',
                borderColor: 'divider',
              }}
            >
              <Stack direction="row" spacing={1.5} justifyContent="flex-end" flexWrap="wrap">
                <Button id={ids.back} variant="outlined" onClick={() => setScreen('explainer')}>
                  Back to explainer
                </Button>
                <Button
                  variant="outlined"
                  onClick={() => void saveStage63Copy()}
                  disabled={paintedDoorBusy}
                >
                  {saving ? 'Saving…' : pretotypingCopy.saveMeasureLabel}
                </Button>
                <Button
                  id={ids.continue}
                  variant="contained"
                  onClick={() => void lockPhase6()}
                  disabled={paintedDoorBusy}
                >
                  {lockingPhase6 ? 'Locking…' : pretotypingCopy.lockPhase6Label}
                </Button>
              </Stack>
            </Box>
          ) : (
            <StageStepFooter
              backId={ids.back}
              primaryId={ids.continue}
              backLabel="Back"
              onBack={() => setScreen('explainer')}
              primaryLabel="View outcome"
              onPrimary={() => setScreen('report')}
            />
          )}
        </Box>
      ) : null}

      {screen === 'report' ? (
        <Box id={ids.report}>
          {sectionId === 'icp_refinement' ? <IcpRefinementReport draft={stage61} /> : null}
          {sectionId === 'landing_experiment' ? (
            <LandingExperimentReport draft={stage62} />
          ) : null}
          {sectionId === 'painted_door' ? (
            <PaintedDoorReport
              copy={stage63Copy}
              deploy={stage63Deploy}
              funnelArms={funnelArms}
              phase6Locked={phase6Locked}
            />
          ) : null}

          <StageStepFooter
            backId={ids.back}
            primaryId={ids.continue}
            backLabel={lockedFor(sectionId) ? 'Review process' : 'Back'}
            onBack={() =>
              setScreen(lockedFor(sectionId) ? 'process' : 'explainer')
            }
            primaryLabel={
              sectionId === 'icp_refinement'
                ? pretotypingCopy.proceedToLandingExperiment
                : sectionId === 'landing_experiment'
                  ? pretotypingCopy.proceedToPaintedDoor
                  : phase6Locked
                    ? 'MVP unlocked — IDE stays locked'
                    : 'Stay on preview'
            }
            onPrimary={() => {
              if (sectionId === 'icp_refinement') {
                setSectionId('landing_experiment');
                setScreen(stage62Locked ? 'report' : 'explainer');
              } else if (sectionId === 'landing_experiment') {
                setSectionId('painted_door');
                setScreen('explainer');
              }
            }}
            primaryDisabled={
              (sectionId === 'icp_refinement' && !stage61Locked) ||
              (sectionId === 'landing_experiment' && !stage62Locked) ||
              sectionId === 'painted_door'
            }
          />
        </Box>
      ) : null}
    </Box>
  );
}
