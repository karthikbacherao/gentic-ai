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
  mvpLaunchCopy,
  mvpLaunchExplainers,
  mvpLaunchIds,
  mvpLaunchSectionIds,
  mvpLaunchStepper,
  type MvpLaunchCmsSectionId,
} from '@/cms/mvp-launch';
import { SectionExplainer } from '@/components/dashboard/SectionExplainer';
import { StageStepFooter } from '@/components/dashboard/StageStepFooter';
import { readJsonResponse } from '@/lib/http/read-json-response';
import {
  emptyBuildProgressDraft,
  emptyHomepageCopyDraft,
  emptyMvpBuildDraft,
  type BuildProgressDraft,
  type HomepageCopyDraft,
  type MvpBuildDraft,
} from '@/lib/mvp-launch/artifacts/schemas';
import { BuildProgressSection } from './BuildProgressSection';
import { HomepageCopySection } from './HomepageCopySection';
import { LaunchMeasureSection, type MeasureSnapshot } from './LaunchMeasureSection';
import { MvpLaunchBreadcrumbs, type MvpLaunchScreen } from './MvpLaunchBreadcrumbs';
import { StartBuildSection } from './StartBuildSection';

function isSectionId(value: string | undefined | null): value is MvpLaunchCmsSectionId {
  return Boolean(value && (mvpLaunchSectionIds as readonly string[]).includes(value));
}

function isScreen(value: string | undefined | null): value is MvpLaunchScreen {
  return value === 'explainer' || value === 'process' || value === 'report';
}

const emptyMeasure: MeasureSnapshot = {
  urls: {},
  funnelSummary: { views: 0, signups: 0, logins: 0 },
  retention: { day14Rate: null, day30Rate: null, targetMin: 0.3, targetStretch: 0.4 },
};

export function MvpLaunchSectionFlow() {
  const [sectionId, setSectionId] = React.useState<MvpLaunchCmsSectionId>('homepage');
  const [screen, setScreen] = React.useState<MvpLaunchScreen>('explainer');

  const [homepage, setHomepage] = React.useState<HomepageCopyDraft>(emptyHomepageCopyDraft());
  const [homepageLocked, setHomepageLocked] = React.useState(false);
  const [build, setBuild] = React.useState<MvpBuildDraft>(emptyMvpBuildDraft());
  const [progress, setProgress] = React.useState<BuildProgressDraft>(emptyBuildProgressDraft());
  const [live, setLive] = React.useState(false);
  const [measure, setMeasure] = React.useState<MeasureSnapshot>(emptyMeasure);
  const [masterLocked, setMasterLocked] = React.useState(false);
  const [showTechnical, setShowTechnical] = React.useState(false);

  const [error, setError] = React.useState<string | null>(null);
  const [loadingState, setLoadingState] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [generating, setGenerating] = React.useState(false);
  const [locking, setLocking] = React.useState(false);

  const sectionIndex = mvpLaunchStepper.sections.findIndex((s) => s.id === sectionId);
  const ids = mvpLaunchIds.section(sectionId);
  const explainer = mvpLaunchExplainers[sectionId];

  const lockedFor = React.useCallback(
    (id: MvpLaunchCmsSectionId) => {
      if (id === 'homepage') return homepageLocked;
      if (id === 'build') return build.processStep === 'started';
      if (id === 'progress') return live;
      if (id === 'measure') return masterLocked;
      return false;
    },
    [homepageLocked, build.processStep, live, masterLocked],
  );

  const refreshProgress = React.useCallback(async () => {
    try {
      const response = await fetch('/api/mvp-launch/steps/progress', {
        credentials: 'same-origin',
      });
      const data = await readJsonResponse<{
        progress?: BuildProgressDraft;
        live?: boolean;
        build?: MvpBuildDraft;
        error?: string;
      }>(response);
      if (!response.ok) {
        setError(data.error || `Progress refresh failed (${response.status})`);
        return;
      }
      if (data.progress) setProgress(data.progress);
      if (data.build) setBuild(data.build);
      setLive(Boolean(data.live));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Progress refresh failed');
    }
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch('/api/mvp-launch/state', { credentials: 'same-origin' });
        const data = await readJsonResponse<{
          mvpLaunch?: { currentStep?: string; currentScreen?: string };
          homepage?: { draft?: HomepageCopyDraft; locked?: boolean };
          build?: { draft?: MvpBuildDraft };
          progress?: { draft?: BuildProgressDraft; live?: boolean };
          master?: { locked?: boolean };
          error?: string;
        }>(response);
        if (cancelled) return;
        if (!response.ok) {
          setError(data.error || `Failed to load MVP Launch state (${response.status})`);
          return;
        }
        if (data.homepage?.draft) setHomepage(data.homepage.draft);
        if (data.homepage?.locked) setHomepageLocked(true);
        if (data.build?.draft) setBuild(data.build.draft);
        if (data.progress?.draft) setProgress(data.progress.draft);
        setLive(Boolean(data.progress?.live));
        if (data.master?.locked) setMasterLocked(true);
        if (isSectionId(data.mvpLaunch?.currentStep)) setSectionId(data.mvpLaunch!.currentStep!);
        if (isScreen(data.mvpLaunch?.currentScreen)) setScreen(data.mvpLaunch!.currentScreen!);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Failed to load MVP Launch state');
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
    if (sectionId !== 'progress' || live || build.processStep !== 'started') return undefined;
    const timer = setInterval(() => {
      void refreshProgress();
    }, 4000);
    return () => clearInterval(timer);
  }, [sectionId, live, build.processStep, refreshProgress]);

  React.useEffect(() => {
    if (sectionId !== 'measure') return;
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch('/api/mvp-launch/steps/measure', {
          credentials: 'same-origin',
        });
        const data = await readJsonResponse<MeasureSnapshot & { locked?: boolean; error?: string }>(
          response,
        );
        if (cancelled) return;
        if (!response.ok) {
          setError(data.error || `Measure load failed (${response.status})`);
          return;
        }
        setMeasure({
          urls: data.urls || {},
          funnelSummary: data.funnelSummary || emptyMeasure.funnelSummary,
          retention: data.retention || emptyMeasure.retention,
          locked: data.locked,
        });
        if (data.locked) setMasterLocked(true);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Measure load failed');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sectionId]);

  async function saveHomepage() {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/mvp-launch/steps/homepage', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft: homepage }),
      });
      const data = await readJsonResponse<{ draft?: HomepageCopyDraft; error?: string }>(response);
      if (!response.ok) throw new Error(data.error || 'Save failed');
      if (data.draft) setHomepage(data.draft);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function prefillHomepage() {
    setGenerating(true);
    setError(null);
    try {
      const response = await fetch('/api/mvp-launch/steps/homepage', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'prefill' }),
      });
      const data = await readJsonResponse<{ draft?: HomepageCopyDraft; error?: string }>(response);
      if (!response.ok) throw new Error(data.error || 'Prefill failed');
      if (data.draft) {
        setHomepage(data.draft);
        setScreen('process');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Prefill failed');
    } finally {
      setGenerating(false);
    }
  }

  async function approveHomepage() {
    setLocking(true);
    setError(null);
    try {
      await saveHomepage();
      const response = await fetch('/api/mvp-launch/steps/homepage', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft: homepage }),
      });
      const data = await readJsonResponse<{ locked?: HomepageCopyDraft; error?: string }>(response);
      if (!response.ok) throw new Error(data.error || 'Approve failed');
      if (data.locked) setHomepage(data.locked);
      setHomepageLocked(true);
      setScreen('report');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Approve failed');
    } finally {
      setLocking(false);
    }
  }

  async function startBuild(options?: { force?: boolean }) {
    setLocking(true);
    setError(null);
    try {
      const response = await fetch('/api/mvp-launch/steps/build', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft: build, force: Boolean(options?.force) }),
      });
      const data = await readJsonResponse<{
        draft?: MvpBuildDraft;
        progress?: BuildProgressDraft;
        error?: string;
      }>(response);
      if (!response.ok) throw new Error(data.error || 'Start build failed');
      if (data.draft) setBuild(data.draft);
      if (data.progress) setProgress(data.progress);
      setSectionId('progress');
      setScreen('process');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Start build failed');
    } finally {
      setLocking(false);
    }
  }

  async function resetAndRestartBuild() {
    setLocking(true);
    setError(null);
    try {
      const resetResponse = await fetch('/api/mvp-launch/steps/build', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reset: true }),
      });
      const resetData = await readJsonResponse<{
        draft?: MvpBuildDraft;
        progress?: BuildProgressDraft;
        error?: string;
      }>(resetResponse);
      if (!resetResponse.ok) throw new Error(resetData.error || 'Reset build failed');
      setBuild(resetData.draft || emptyMvpBuildDraft());
      setProgress(resetData.progress || emptyBuildProgressDraft());
      setLive(false);
      setSectionId('build');
      setScreen('process');
      await startBuild({ force: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Reset build failed');
      setLocking(false);
    }
  }

  async function lockBaseline() {
    setLocking(true);
    setError(null);
    try {
      const response = await fetch('/api/mvp-launch/steps/measure', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await readJsonResponse<{ error?: string }>(response);
      if (!response.ok) throw new Error(data.error || 'Lock failed');
      setMasterLocked(true);
      setMeasure((prev) => ({ ...prev, locked: true }));
      setScreen('report');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Lock failed');
    } finally {
      setLocking(false);
    }
  }

  function primaryLabel(): string {
    if (screen === 'explainer') return 'Continue to process';
    if (sectionId === 'homepage') {
      if (homepageLocked) return 'Continue to Start build';
      return mvpLaunchCopy.approveHomepage;
    }
    if (sectionId === 'build') {
      if (build.processStep === 'started') return 'Continue to progress';
      return mvpLaunchCopy.startBuild;
    }
    if (sectionId === 'progress') {
      if (live) return mvpLaunchCopy.continueWhenLive;
      return 'Refresh progress';
    }
    if (masterLocked) return 'Baseline locked';
    return mvpLaunchCopy.lockBaseline;
  }

  async function onPrimary() {
    if (screen === 'explainer') {
      if (sectionId === 'homepage' && !homepage.sections.length) {
        await prefillHomepage();
        return;
      }
      setScreen('process');
      return;
    }
    if (sectionId === 'homepage') {
      if (homepageLocked) {
        setSectionId('build');
        setScreen('explainer');
        return;
      }
      await approveHomepage();
      return;
    }
    if (sectionId === 'build') {
      if (build.processStep === 'started') {
        setSectionId('progress');
        setScreen('process');
        return;
      }
      await startBuild();
      return;
    }
    if (sectionId === 'progress') {
      if (live) {
        setSectionId('measure');
        setScreen('explainer');
        return;
      }
      await refreshProgress();
      return;
    }
    if (!masterLocked) await lockBaseline();
  }

  function onBack() {
    if (screen === 'report') {
      setScreen('process');
      return;
    }
    if (screen === 'process') {
      setScreen('explainer');
      return;
    }
    if (sectionIndex > 0) {
      const prev = mvpLaunchStepper.sections[sectionIndex - 1]?.id as MvpLaunchCmsSectionId;
      setSectionId(prev);
      setScreen(lockedFor(prev) ? 'report' : 'explainer');
    }
  }

  if (loadingState) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Stack spacing={3} id={mvpLaunchIds.page}>
      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
        <Typography variant="h4" component="h1">
          {mvpLaunchCopy.pageTitle}
        </Typography>
        <Chip
          size="small"
          label={mvpLaunchCopy.progressChip(sectionIndex + 1, mvpLaunchStepper.sections.length)}
        />
      </Stack>

      <Stepper nonLinear activeStep={sectionIndex} id={mvpLaunchIds.stepper.root}>
        {mvpLaunchStepper.sections.map((section) => (
          <Step key={section.id} completed={lockedFor(section.id as MvpLaunchCmsSectionId)}>
            <StepButton
              id={mvpLaunchIds.stepper.step(section.id)}
              onClick={() => {
                const id = section.id as MvpLaunchCmsSectionId;
                if (
                  id === 'homepage' ||
                  (id === 'build' && homepageLocked) ||
                  (id === 'progress' && build.processStep === 'started') ||
                  (id === 'measure' && live)
                ) {
                  setSectionId(id);
                  setScreen(lockedFor(id) ? 'report' : 'explainer');
                }
              }}
            >
              {section.label}
            </StepButton>
          </Step>
        ))}
      </Stepper>

      <MvpLaunchBreadcrumbs
        screen={screen}
        locked={lockedFor(sectionId)}
        onNavigate={(next) => setScreen(next)}
      />

      {error ? (
        <Alert severity="error" id={ids.error} onClose={() => setError(null)}>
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
            pitfalls={explainer.pitfalls}
            successMetric={explainer.successMetric}
            visual={{
              type: explainer.visual.type,
              id: `${ids.explainer}-visual`,
              ariaLabel: explainer.visual.ariaLabel,
              caption: explainer.visual.caption,
              steps: explainer.visual.steps,
            }}
          />
        </Box>
      ) : null}

      {screen === 'process' || screen === 'report' ? (
        <Box id={screen === 'report' ? ids.report : ids.form}>
          {sectionId === 'homepage' ? (
            <HomepageCopySection
              draft={homepage}
              locked={homepageLocked}
              outcomeView={screen === 'report'}
              onChange={setHomepage}
            />
          ) : null}
          {sectionId === 'build' ? (
            <StartBuildSection
              homepage={homepage}
              build={build}
              outcomeView={screen === 'report'}
              onRestartBuild={() => void resetAndRestartBuild()}
              restarting={locking}
            />
          ) : null}
          {sectionId === 'progress' ? (
            <BuildProgressSection
              progress={progress}
              live={live}
              showTechnical={showTechnical}
              onToggleTechnical={() => setShowTechnical((v) => !v)}
              onRestartBuild={() => void resetAndRestartBuild()}
              restarting={locking}
              outcomeView={screen === 'report'}
            />
          ) : null}
          {sectionId === 'measure' ? (
            <LaunchMeasureSection
              measure={{ ...measure, locked: masterLocked || measure.locked }}
              outcomeView={screen === 'report' || masterLocked}
            />
          ) : null}
        </Box>
      ) : null}

      <StageStepFooter
        backId={ids.back}
        primaryId={ids.continue}
        onBack={onBack}
        onPrimary={() => void onPrimary()}
        primaryLabel={
          locking || saving || generating ? 'Working…' : primaryLabel()
        }
        primaryDisabled={
          locking ||
          saving ||
          generating ||
          (sectionId === 'measure' && masterLocked && screen === 'report')
        }
      />

      {sectionId === 'homepage' && screen === 'process' && !homepageLocked ? (
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" onClick={() => void prefillHomepage()} disabled={generating}>
            {generating ? mvpLaunchCopy.generating : mvpLaunchCopy.generate}
          </Button>
          <Button variant="text" onClick={() => void saveHomepage()} disabled={saving}>
            {mvpLaunchCopy.save}
          </Button>
        </Stack>
      ) : null}
    </Stack>
  );
}
