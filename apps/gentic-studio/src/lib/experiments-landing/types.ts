export type ExperimentLandingSection = {
  key: string;
  title: string;
  body?: string;
  bullets?: string[];
};

export type ExperimentLandingProductContext = {
  productName?: string;
  oneLiner?: string;
  problem?: string;
  audience?: string;
  industry?: string;
  valueProps?: string[];
  differentiation?: string;
};

export type ExperimentLandingArm = {
  expId: string;
  icpId: string;
  hypId: string;
  path: string;
  utmCampaign: string;
  copy: {
    hero: string;
    subhead: string;
    proofBullets: string[];
    ctaLabel: string;
    waitlistFraming: string;
    surveyQuestions: [string, string, string];
    faqAeo: Array<{ q: string; a: string }>;
    seo: { title: string; description: string; ogImageHint?: string };
    /** Optional expanded landing sections (max 5). */
    sections?: ExperimentLandingSection[];
  };
};

export type CreateExperimentLandingRequest = {
  tenantId: string;
  founderUserId: string;
  launchOsProjectId: string;
  slug: string;
  title: string;
  arms: ExperimentLandingArm[];
  eventIngestUrl: string;
  ingestToken: string;
  locale?: string;
  /** Product/app context so the agent can write full multi-section copy. */
  productContext?: ExperimentLandingProductContext;
};

export type ExperimentLandingStatus =
  | 'created'
  | 'scaffolding'
  | 'building'
  | 'publishing'
  | 'ready'
  | 'error';

export type ExperimentLandingResource = {
  id: string;
  status: ExperimentLandingStatus;
  appUrl?: string;
  repoUrl?: string;
  vercelProjectId?: string;
  agentId?: string;
  runId?: string;
  errorMessage?: string;
  arms: Array<{ expId: string; path: string; utmCampaign: string }>;
  createdAt: string;
  updatedAt: string;
};

export type StoredExperimentLanding = ExperimentLandingResource & {
  slug: string;
  title: string;
  tenantId: string;
  founderUserId: string;
  brief: CreateExperimentLandingRequest;
  buildComplete?: boolean;
  /** Populated when materializing packages/mvp-app-template */
  scaffoldSummary?: {
    fileCount: number;
    hasBrief: boolean;
    hasArmRoute: boolean;
    templateRoot: string;
  };
  /** Last agent prompt (non-secret) for audit / resume */
  lastPromptPreview?: string;
};
