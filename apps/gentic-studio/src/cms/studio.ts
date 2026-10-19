export const studioAppMeta = {
  productName: 'Gentic Studio',
  tagline: 'Build agent-native apps with Cloud Agents',
} as const;

export const studioIds = {
  home: { page: 'studio-home', newProject: 'studio-new-project' },
  intake: {
    page: 'studio-intake',
    title: 'studio-intake-title',
    pitch: 'studio-intake-pitch',
    tier: 'studio-intake-tier',
    rsi: 'studio-intake-rsi',
    next: 'studio-intake-next',
    submit: 'studio-intake-submit',
    generating: 'studio-intake-generating',
  },
  project: {
    page: 'studio-project',
    runPipeline: 'studio-run-pipeline',
    publish: 'studio-publish',
    buildPlan: 'studio-build-plan',
    stages: 'studio-stages',
    appLink: 'studio-app-link',
    rsi: 'studio-project-rsi',
    rsiRunNow: 'studio-project-rsi-run-now',
  },
} as const;

export const studioNav = {
  sections: [
    {
      id: 'main',
      items: [
        { id: 'home', label: 'Projects', path: '/', icon: 'apps' },
        { id: 'new', label: 'New app', path: '/new', icon: 'add' },
      ],
    },
  ],
} as const;

export type IntakeChoice = { id: string; label: string };
export type IntakeSelectionMode = 'single' | 'multiple';
export type IntakeQuestion = {
  id: string;
  prompt: string;
  choices: [IntakeChoice, IntakeChoice, IntakeChoice];
  /** single = one option; multiple = one or more options */
  selection: IntakeSelectionMode;
  /** Always offer free-form as fourth option in UI */
  freeFormHint: string;
};

export const studioTier = [
  {
    id: 'mvp' as const,
    label: 'MVP',
    description: 'One primary agent, thin UI, shared DB schema, ship fast.',
  },
  {
    id: 'startup' as const,
    label: 'Startup',
    description: 'Multi-tenant agent product with tools, workflows, and growth hooks.',
  },
  {
    id: 'enterprise' as const,
    label: 'Enterprise',
    description: 'SSO/RBAC, audit, durable workflows, and governed knowledge.',
  },
] as const;

export const studioCopy = {
  homeTitle: 'Agent-native apps',
  homeSubtitle: 'Intake an idea, scaffold from gentic-starter, research a PRD, and run Cloud Agents.',
  newTitle: 'New agent-native app',
  newSubtitle:
    'Describe the idea and tier — Studio generates thorough questions so agents, knowledge, tools, and workflows can be fully specified.',
  generatingQuestions: 'Generating tailored questions from your idea…',
  projectTitle: 'Build pipeline',
  runPipeline: 'Run / continue pipeline',
  publish: 'Publish to Vercel',
  publishHint:
    'Manual step: after Build app finishes (and its PR is auto-merged when STUDIO_PR_MERGE_MODE allows), publish to Vercel. Studio creates/updates the Vercel project, pushes platform env, tracks deployment progress, and shows the app URL when READY.',
  dryRunHint:
    'STUDIO_DRY_RUN simulates GitHub and Cursor when credentials are missing. Agent ids like bc-nosdk-* / bc-dryrun-* mean no real Cloud Agent ran — no PRs were opened.',
  rsiLabel: 'Enable Recursive Self Improvement',
  rsiTooltip:
    'When enabled, Studio improves the published app every day at 08:00. It reads (or generates) a future-feature backlog, picks 3–5 features, runs the full build discipline (design docs → test specs → implement → quality gates), writes a release doc, merges, and publishes a new version.',
  rsiProjectHint:
    'Toggle anytime after publish. Daily releases ship at 08:00 in the project timezone (default UTC / STUDIO_RSI_TIMEZONE).',
} as const;

export const stageLabels: Record<string, string> = {
  intake: 'Intake',
  scaffold: 'Scaffold repo',
  research: 'Research PRD',
  architecture: 'Architecture',
  db_contract: 'DB contract',
  build_plan: 'Build plan',
  design_docs: 'Design docs',
  test_specs: 'Test specs',
  implement: 'Build app',
  publish: 'Publish',
};
