import type { AppTier, ArtifactKind, BuildTaskStatus, PipelineStage } from '@/lib/constants';

export type SecurityContext = {
  tenantId: string;
  userId: string;
  role?: string;
};

export type DatabaseResponse<T = unknown> = {
  success: boolean;
  data?: T;
  error?: string;
};

export type StudioFeatureStatus =
  | 'pending'
  | 'selected'
  | 'in_progress'
  | 'done'
  | 'deferred';

export type StudioRsiReleaseStatus = 'pending' | 'running' | 'finished' | 'failed';

export type StudioProjectRecord = {
  id: string;
  tenantId: string;
  userId: string;
  title: string;
  pitch: string;
  tier: AppTier;
  slug: string;
  githubRepo: string | null;
  githubUrl: string | null;
  pgSchema: string;
  stage: PipelineStage;
  status: string;
  platformAccessToken: string | null;
  platformTenantId: string | null;
  vercelProjectId: string | null;
  vercelDeploymentId: string | null;
  vercelDeploymentUrl: string | null;
  vercelAppUrl: string | null;
  vercelDeploymentStatus: string | null;
  recursiveSelfImprovement: boolean;
  rsiTimezone: string;
  rsiReleaseVersion: number;
  rsiStatus: string | null;
  rsiLastError: string | null;
  rsiLastRunAt: string | null;
  rsiNextRunAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type StudioAnswerRecord = {
  id: string;
  tenantId: string;
  userId: string;
  projectId: string;
  questionId: string;
  /** Comma-joined choice ids for display / legacy */
  choiceId: string | null;
  /** Selected choice ids (supports multi-select) */
  choiceIds: string[];
  freeText: string | null;
  createdAt: string;
};

export type StudioArtifactRecord = {
  id: string;
  tenantId: string;
  userId: string;
  projectId: string;
  kind: ArtifactKind | string;
  path: string;
  content: string;
  commitSha: string | null;
  createdAt: string;
  updatedAt: string;
};

export type StudioAgentRunRecord = {
  id: string;
  tenantId: string;
  userId: string;
  projectId: string;
  stage: PipelineStage | string;
  cursorAgentId: string | null;
  runId: string | null;
  status: string;
  promptHash: string | null;
  error: string | null;
  prUrl: string | null;
  createdAt: string;
  updatedAt: string;
};

export type StudioBuildTaskRecord = {
  id: string;
  tenantId: string;
  userId: string;
  projectId: string;
  taskKey: string;
  title: string;
  ownerAgent: string | null;
  status: BuildTaskStatus | string;
  sortOrder: number;
  agentRunId: string | null;
  prUrl: string | null;
  createdAt: string;
  updatedAt: string;
};

export type StudioFeatureRecord = {
  id: string;
  tenantId: string;
  userId: string;
  projectId: string;
  featureKey: string;
  title: string;
  description: string;
  status: StudioFeatureStatus | string;
  priority: number;
  sortOrder: number;
  releaseId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type StudioRsiReleaseRecord = {
  id: string;
  tenantId: string;
  userId: string;
  projectId: string;
  version: number;
  status: StudioRsiReleaseStatus | string;
  featureKeys: string[];
  releaseDocPath: string | null;
  agentRunId: string | null;
  prUrl: string | null;
  error: string | null;
  startedAt: string;
  finishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateProjectInput = {
  title: string;
  pitch: string;
  tier: AppTier;
  slug: string;
  pgSchema: string;
  recursiveSelfImprovement?: boolean;
  rsiTimezone?: string;
};

export type AnswerInput = {
  questionId: string;
  choiceId?: string | null;
  choiceIds?: string[];
  freeText?: string | null;
};

export type FeatureInput = {
  featureKey: string;
  title: string;
  description?: string;
  status?: StudioFeatureStatus | string;
  priority?: number;
  sortOrder?: number;
  releaseId?: string | null;
};

export type DatabaseService = {
  createProject(
    context: SecurityContext,
    input: CreateProjectInput,
  ): Promise<DatabaseResponse<StudioProjectRecord>>;
  listProjects(context: SecurityContext): Promise<DatabaseResponse<StudioProjectRecord[]>>;
  listProjectsDueForRsi(nowIso?: string): Promise<DatabaseResponse<StudioProjectRecord[]>>;
  listProjectsWithRsiRunning(): Promise<DatabaseResponse<StudioProjectRecord[]>>;
  listProjectsPublishing(): Promise<DatabaseResponse<StudioProjectRecord[]>>;
  getProject(
    context: SecurityContext,
    projectId: string,
  ): Promise<DatabaseResponse<StudioProjectRecord>>;
  getProjectBySlug(
    context: Pick<SecurityContext, 'tenantId'>,
    slug: string,
  ): Promise<DatabaseResponse<StudioProjectRecord>>;
  updateProject(
    context: SecurityContext,
    projectId: string,
    patch: Partial<
      Pick<
        StudioProjectRecord,
        | 'stage'
        | 'status'
        | 'slug'
        | 'pgSchema'
        | 'githubRepo'
        | 'githubUrl'
        | 'platformAccessToken'
        | 'platformTenantId'
        | 'vercelProjectId'
        | 'vercelDeploymentId'
        | 'vercelDeploymentUrl'
        | 'vercelAppUrl'
        | 'vercelDeploymentStatus'
        | 'recursiveSelfImprovement'
        | 'rsiTimezone'
        | 'rsiReleaseVersion'
        | 'rsiStatus'
        | 'rsiLastError'
        | 'rsiLastRunAt'
        | 'rsiNextRunAt'
      >
    >,
  ): Promise<DatabaseResponse<StudioProjectRecord>>;
  saveAnswers(
    context: SecurityContext,
    projectId: string,
    answers: AnswerInput[],
  ): Promise<DatabaseResponse<StudioAnswerRecord[]>>;
  listAnswers(
    context: SecurityContext,
    projectId: string,
  ): Promise<DatabaseResponse<StudioAnswerRecord[]>>;
  upsertArtifact(
    context: SecurityContext,
    projectId: string,
    input: { kind: string; path: string; content: string; commitSha?: string | null },
  ): Promise<DatabaseResponse<StudioArtifactRecord>>;
  listArtifacts(
    context: SecurityContext,
    projectId: string,
  ): Promise<DatabaseResponse<StudioArtifactRecord[]>>;
  createAgentRun(
    context: SecurityContext,
    projectId: string,
    input: {
      stage: string;
      cursorAgentId?: string | null;
      runId?: string | null;
      status?: string;
      promptHash?: string | null;
    },
  ): Promise<DatabaseResponse<StudioAgentRunRecord>>;
  updateAgentRun(
    context: SecurityContext,
    runId: string,
    patch: Partial<
      Pick<StudioAgentRunRecord, 'status' | 'cursorAgentId' | 'runId' | 'error' | 'prUrl'>
    >,
  ): Promise<DatabaseResponse<StudioAgentRunRecord>>;
  listAgentRuns(
    context: SecurityContext,
    projectId: string,
  ): Promise<DatabaseResponse<StudioAgentRunRecord[]>>;
  replaceBuildTasks(
    context: SecurityContext,
    projectId: string,
    tasks: Array<{
      taskKey: string;
      title: string;
      ownerAgent?: string | null;
      status?: string;
      sortOrder?: number;
    }>,
  ): Promise<DatabaseResponse<StudioBuildTaskRecord[]>>;
  updateBuildTask(
    context: SecurityContext,
    projectId: string,
    taskKey: string,
    patch: Partial<Pick<StudioBuildTaskRecord, 'status' | 'agentRunId' | 'prUrl'>>,
  ): Promise<DatabaseResponse<StudioBuildTaskRecord>>;
  listBuildTasks(
    context: SecurityContext,
    projectId: string,
  ): Promise<DatabaseResponse<StudioBuildTaskRecord[]>>;
  listFeatures(
    context: SecurityContext,
    projectId: string,
  ): Promise<DatabaseResponse<StudioFeatureRecord[]>>;
  replaceFeatures(
    context: SecurityContext,
    projectId: string,
    features: FeatureInput[],
  ): Promise<DatabaseResponse<StudioFeatureRecord[]>>;
  updateFeature(
    context: SecurityContext,
    projectId: string,
    featureKey: string,
    patch: Partial<
      Pick<StudioFeatureRecord, 'status' | 'title' | 'description' | 'priority' | 'releaseId'>
    >,
  ): Promise<DatabaseResponse<StudioFeatureRecord>>;
  createRsiRelease(
    context: SecurityContext,
    projectId: string,
    input: {
      version: number;
      featureKeys: string[];
      status?: string;
      releaseDocPath?: string | null;
    },
  ): Promise<DatabaseResponse<StudioRsiReleaseRecord>>;
  updateRsiRelease(
    context: SecurityContext,
    releaseId: string,
    patch: Partial<
      Pick<
        StudioRsiReleaseRecord,
        'status' | 'featureKeys' | 'releaseDocPath' | 'agentRunId' | 'prUrl' | 'error' | 'finishedAt'
      >
    >,
  ): Promise<DatabaseResponse<StudioRsiReleaseRecord>>;
  listRsiReleases(
    context: SecurityContext,
    projectId: string,
  ): Promise<DatabaseResponse<StudioRsiReleaseRecord[]>>;
};
