/**
 * CMS copy for Phase 7.2 MVP Launch.
 * All founder-visible strings for this tab should live here.
 */

export const mvpLaunchSectionIds = [
  'homepage',
  'build',
  'progress',
  'measure',
] as const;

export type MvpLaunchCmsSectionId = (typeof mvpLaunchSectionIds)[number];

export const mvpLaunchIds = {
  page: 'launchos-mvp-launch-page',
  section: (id: string) => ({
    root: `launchos-mvp-launch-${id}`,
    explainer: `launchos-mvp-launch-${id}-explainer`,
    form: `launchos-mvp-launch-${id}-form`,
    report: `launchos-mvp-launch-${id}-report`,
    error: `launchos-mvp-launch-${id}-error`,
    back: `launchos-mvp-launch-${id}-back`,
    continue: `launchos-mvp-launch-${id}-continue`,
    field: (fieldId: string) => `launchos-mvp-launch-${id}-${fieldId}`,
  }),
  stepper: {
    root: 'launchos-mvp-launch-stepper',
    step: (id: string) => `launchos-mvp-launch-step-${id}`,
  },
} as const;

export const mvpLaunchStepper = {
  title: 'MVP Launch',
  description:
    'Phase 7.2: approve homepage copy, launch the agent build, watch progress, then soft-launch with measurement.',
  sections: [
    { id: 'homepage', label: 'Homepage copy' },
    { id: 'build', label: 'Start build' },
    { id: 'progress', label: 'Build progress' },
    { id: 'measure', label: 'Launch & measure' },
  ],
} as const;

export const mvpLaunchExplainers: Record<
  MvpLaunchCmsSectionId,
  {
    title: string;
    whyItMatters: string;
    methodName: string;
    methodBlurb: string;
    example: string;
    pitfalls: string[];
    successMetric: string;
    visual: {
      type: 'process_steps';
      ariaLabel: string;
      caption: string;
      steps: Array<{ id: string; title: string; blurb: string }>;
    };
  }
> = {
  homepage: {
    title: 'Homepage copy',
    whyItMatters:
      'Your MVP homepage must match the locked PRD promise. Approve 5–9 sections ending in a final CTA before the agent builds.',
    methodName: 'Prefill → Edit → Approve',
    methodBlurb:
      'We draft from your PRD, journeys, and beachhead ICPs. You edit voice and claims, then lock.',
    example: 'Hero → Problem → Solution → Features → Final CTA',
    pitfalls: ['Shipping without a final CTA', 'Inventing features not in the PRD'],
    successMetric: 'Homepage copy locked',
    visual: {
      type: 'process_steps',
      ariaLabel: 'Homepage copy steps',
      caption: 'Prefill → Edit → Approve',
      steps: [
        { id: 'prefill', title: 'Prefill', blurb: 'From PRD' },
        { id: 'edit', title: 'Edit', blurb: '5–9 sections' },
        { id: 'approve', title: 'Approve', blurb: 'Lock copy' },
      ],
    },
  },
  build: {
    title: 'Start MVP build',
    whyItMatters:
      'Launch a Cursor agent through Gentic Studio with your PRD + homepage. Skips questionnaire; provisions a tenant-isolated schema.',
    methodName: 'Confirm brief → Start build',
    methodBlurb:
      'Review the brief summary, then start. Dry-run is default until Studio live credentials are set.',
    example: 'Studio project + pgSchema + seeded PRD',
    pitfalls: ['Starting before homepage approval', 'Editing PRD mid-build'],
    successMetric: 'Build started (Studio project id)',
    visual: {
      type: 'process_steps',
      ariaLabel: 'Start build steps',
      caption: 'Confirm → Start → Agent runs',
      steps: [
        { id: 'confirm', title: 'Confirm', blurb: 'Brief' },
        { id: 'start', title: 'Start', blurb: 'Studio API' },
        { id: 'run', title: 'Run', blurb: 'Agent' },
      ],
    },
  },
  progress: {
    title: 'Build progress',
    whyItMatters:
      'Follow founder-friendly milestones while the agent builds. Celebrate when your MVP goes live.',
    methodName: 'Watch → Celebrate → Continue',
    methodBlurb:
      'Milestones stay plain-language. Technical details (repo, agent id) stay optional.',
    example: 'Building your MVP → Your MVP is live',
    pitfalls: ['Leaving before publish completes', 'Skipping the live celebration'],
    successMetric: 'MVP live URL ready',
    visual: {
      type: 'process_steps',
      ariaLabel: 'Build progress steps',
      caption: 'Workspace → Design → Build → Live',
      steps: [
        { id: 'ws', title: 'Workspace', blurb: 'Scaffold' },
        { id: 'build', title: 'Build', blurb: 'Agent' },
        { id: 'live', title: 'Live', blurb: 'Celebrate' },
      ],
    },
  },
  measure: {
    title: 'Launch readiness & measurement',
    whyItMatters:
      'Soft-launch URLs, usage charts (views / signups / logins), cohort onboarding, and Day-14/30 retention (>30–40%).',
    methodName: 'Invite → Measure → Lock baseline',
    methodBlurb:
      'Hand-hold 10–50 beachhead users. Lock a baseline when Day-14 retention is in; Day-30 keeps tracking.',
    example: 'Views · Signups · Logins · D14 / D30',
    pitfalls: ['No ingest token on the live app', 'Locking with zero activations'],
    successMetric: 'Soft-launch baseline locked',
    visual: {
      type: 'process_steps',
      ariaLabel: 'Measurement steps',
      caption: 'URLs → Cohort → Retention → Lock',
      steps: [
        { id: 'urls', title: 'URLs', blurb: 'Live links' },
        { id: 'cohort', title: 'Cohort', blurb: '10–50' },
        { id: 'lock', title: 'Lock', blurb: 'Baseline' },
      ],
    },
  },
};

export const mvpLaunchCopy = {
  pageTitle: 'MVP Launch',
  progressChip: (n: number, total: number) => `MVP Launch · Section ${n} of ${total}`,
  generate: 'Prefill homepage',
  generating: 'Prefilling…',
  save: 'Save draft',
  approveHomepage: 'Approve homepage',
  startBuild: 'Start MVP build',
  restartBuild: 'Reset & restart build',
  continueWhenLive: 'Continue to measurement',
  lockBaseline: 'Lock soft-launch baseline',
  showTechnicalDetails: 'Show technical details',
  hideTechnicalDetails: 'Hide technical details',
  dryRunHint:
    'Dry-run mode: milestones advance on a timer (~2 min to live) with no GitHub/Vercel side effects. Set LAUNCHOS_STUDIO_MVP_LIVE=1 (and GENTIC_STUDIO_BASE_URL) for a real Studio/agent build. Use Reset & restart build to re-run from the first milestone.',
  liveStudioHint:
    'Live Studio mode: Start MVP build calls Gentic Studio /api/mvp-apps. Each Start / Reset & restart creates a new Studio run (wipe alone is not enough — Studio keyed the prior live app by brief).',
  emptyHomepageHint: 'No sections yet — Prefill homepage from your locked PRD.',
  founderMilestones: {
    workspace: 'Setting up your app workspace',
    design: 'Designing the product shape',
    plan: 'Planning the build',
    build: 'Building your MVP',
    publish: 'Going live',
    live: 'Your MVP is live',
  },
  congratulations: {
    homepageApproved: {
      title: 'Homepage approved',
      body: 'Nice work — your MVP homepage copy is locked. Next, start the agent build with this brief.',
    },
    mvpLive: {
      title: 'Congratulations — your MVP is live!',
      body: 'The build finished and your app is ready for a soft launch. Share the URL with your beachhead cohort, then track views, signups, and logins.',
      cta: 'Open your MVP',
    },
    baselineLocked: {
      title: 'Soft-launch baseline locked',
      body: 'You locked activation and retention baselines. Keep inviting the cohort and watch Day-14 / Day-30 retention toward 30–40%.',
    },
  },
} as const;

export const mvpLaunchNavSections = mvpLaunchSectionIds.map((id) => ({
  id,
  label: mvpLaunchStepper.sections.find((s) => s.id === id)?.label || id,
}));
