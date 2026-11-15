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
import { IcpRefinementReport } from './IcpRefinementReport';
import { IcpRefinementSection } from './IcpRefinementSection';
import { LandingExperimentReport } from './LandingExperimentReport';
import { LandingExperimentSection } from './LandingExperimentSection';
import {
  PretotypingBreadcrumbs,
  type PretotypingScreen,
} from './PretotypingBreadcrumbs';

function isSectionId(value: string | undefined | null): value is PretotypingCmsSectionId {
  return Boolean(value && (pretotypingSectionIds as readonly string[]).includes(value));
}

export function PretotypingSectionFlow() {
  const [sectionId, setSectionId] =
    React.useState<PretotypingCmsSectionId>('icp_refinement');
  const [screen, setScreen] = React.useState<PretotypingScreen>('explainer');

  const [stage61, setStage61] = React.useState<Stage61Draft>(emptyStage61Draft());
  const [stage61Locked, setStage61Locked] = React.useState(false);
  const [stage62, setStage62] = React.useState<Stage62Draft>(emptyStage62Draft());
  const [stage62Locked, setStage62Locked] = React.useState(false);
  const [expSavedRevision, setExpSavedRevision] = React.useState(0);
  const [expEditRevision, setExpEditRevision] = React.useState(0);

  const [error, setError] = React.useState<string | null>(null);
  const [loadingState, setLoadingState] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [generating, setGenerating] = React.useState(false);

  const sectionIndex = pretotypingStepper.sections.findIndex((s) => s.id === sectionId);
  const ids = pretotypingIds.section(sectionId);
  const explainer = pretotypingExplainers[sectionId];

  const lockedFor = React.useCallback(
    (id: PretotypingCmsSectionId) => {
      if (id === 'icp_refinement') return stage61Locked;
      if (id === 'landing_experiment') return stage62Locked;
      return false;
    },
    [stage61Locked, stage62Locked],
  );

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

  const goSection = (id: PretotypingCmsSectionId) => {
    if (id === 'landing_experiment' && !stage61Locked) return;
    if (id === 'painted_door' && !stage62Locked) return;
    setSectionId(id);
    if (lockedFor(id)) setScreen('report');
    else setScreen('explainer');
  };

  const goScreen = (next: PretotypingScreen) => {
    if (sectionId === 'painted_door' && next === 'process') {
      setScreen('explainer');
      return;
    }
    setScreen(next);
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
            completed={
              section.id === 'painted_door'
                ? false
                : lockedFor(section.id as PretotypingCmsSectionId)
            }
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
            onPrimary={() =>
              setScreen(sectionId === 'painted_door' ? 'report' : 'process')
            }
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

      {screen === 'report' ? (
        <Box id={ids.report}>
          {sectionId === 'icp_refinement' ? <IcpRefinementReport draft={stage61} /> : null}
          {sectionId === 'landing_experiment' ? (
            <LandingExperimentReport draft={stage62} />
          ) : null}
          {sectionId === 'painted_door' ? (
            <Alert severity="info">{pretotypingCopy.paintedDoorStub}</Alert>
          ) : null}

          <StageStepFooter
            backId={ids.back}
            primaryId={ids.continue}
            backLabel={lockedFor(sectionId) ? 'Review process' : 'Back'}
            onBack={() =>
              setScreen(
                sectionId === 'painted_door'
                  ? 'explainer'
                  : lockedFor(sectionId)
                    ? 'process'
                    : 'explainer',
              )
            }
            primaryLabel={
              sectionId === 'icp_refinement'
                ? pretotypingCopy.proceedToLandingExperiment
                : sectionId === 'landing_experiment'
                  ? pretotypingCopy.proceedToPaintedDoor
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
              (sectionId === 'landing_experiment' && !stage62Locked)
            }
          />
        </Box>
      ) : null}
    </Box>
  );
}
