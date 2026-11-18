import { PrismaClient } from '@/generated/prisma';
import { resolvePrismaDatabaseUrl } from './config';
import type {
  AnswerInput,
  CreateProjectInput,
  DatabaseResponse,
  DatabaseService,
  FeatureInput,
  StudioAgentRunRecord,
  StudioAnswerRecord,
  StudioArtifactRecord,
  StudioBuildTaskRecord,
  StudioFeatureRecord,
  StudioProjectRecord,
  StudioRsiReleaseRecord,
} from './types';
import type { AppTier, PipelineStage } from '@/lib/constants';

let prisma: PrismaClient | undefined;

export function getPrisma(): PrismaClient {
  if (!prisma) {
    const url = resolvePrismaDatabaseUrl();
    if (!url) {
      throw new Error('DATABASE_URL is required when STUDIO_DB_MODE=prisma');
    }
    prisma = new PrismaClient({
      datasources: { db: { url } },
    });
  }
  return prisma;
}

function ok<T>(data: T): DatabaseResponse<T> {
  return { success: true, data };
}

function fail(error: string): DatabaseResponse<never> {
  return { success: false, error };
}

function toProject(row: {
  id: string;
  tenantId: string;
  userId: string;
  title: string;
  pitch: string;
  tier: string;
  slug: string;
  githubRepo: string | null;
  githubUrl: string | null;
  pgSchema: string;
  stage: string;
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
  rsiLastRunAt: Date | null;
  rsiNextRunAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): StudioProjectRecord {
  return {
    id: row.id,
    tenantId: row.tenantId,
    userId: row.userId,
    title: row.title,
    pitch: row.pitch,
    tier: row.tier as AppTier,
    slug: row.slug,
    githubRepo: row.githubRepo,
    githubUrl: row.githubUrl,
    pgSchema: row.pgSchema,
    stage: row.stage as PipelineStage,
    status: row.status,
    platformAccessToken: row.platformAccessToken,
    platformTenantId: row.platformTenantId,
    vercelProjectId: row.vercelProjectId,
    vercelDeploymentId: row.vercelDeploymentId,
    vercelDeploymentUrl: row.vercelDeploymentUrl,
    vercelAppUrl: row.vercelAppUrl,
    vercelDeploymentStatus: row.vercelDeploymentStatus,
    recursiveSelfImprovement: row.recursiveSelfImprovement,
    rsiTimezone: row.rsiTimezone || 'UTC',
    rsiReleaseVersion: row.rsiReleaseVersion ?? 0,
    rsiStatus: row.rsiStatus,
    rsiLastError: row.rsiLastError,
    rsiLastRunAt: row.rsiLastRunAt?.toISOString() ?? null,
    rsiNextRunAt: row.rsiNextRunAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function parseChoiceIds(choiceId: string | null): string[] {
  if (!choiceId) return [];
  return choiceId
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
}

function toAnswer(row: {
  id: string;
  tenantId: string;
  userId: string;
  projectId: string;
  questionId: string;
  choiceId: string | null;
  freeText: string | null;
  createdAt: Date;
}): StudioAnswerRecord {
  const choiceIds = parseChoiceIds(row.choiceId);
  return {
    id: row.id,
    tenantId: row.tenantId,
    userId: row.userId,
    projectId: row.projectId,
    questionId: row.questionId,
    choiceId: row.choiceId,
    choiceIds,
    freeText: row.freeText,
    createdAt: row.createdAt.toISOString(),
  };
}

function toArtifact(row: {
  id: string;
  tenantId: string;
  userId: string;
  projectId: string;
  kind: string;
  path: string;
  content: string;
  commitSha: string | null;
  createdAt: Date;
  updatedAt: Date;
}): StudioArtifactRecord {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toAgentRun(row: {
  id: string;
  tenantId: string;
  userId: string;
  projectId: string;
  stage: string;
  cursorAgentId: string | null;
  runId: string | null;
  status: string;
  promptHash: string | null;
  error: string | null;
  prUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}): StudioAgentRunRecord {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toBuildTask(row: {
  id: string;
  tenantId: string;
  userId: string;
  projectId: string;
  taskKey: string;
  title: string;
  ownerAgent: string | null;
  status: string;
  sortOrder: number;
  agentRunId: string | null;
  prUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}): StudioBuildTaskRecord {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toFeature(row: {
  id: string;
  tenantId: string;
  userId: string;
  projectId: string;
  featureKey: string;
  title: string;
  description: string;
  status: string;
  priority: number;
  sortOrder: number;
  releaseId: string | null;
  createdAt: Date;
  updatedAt: Date;
}): StudioFeatureRecord {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function parseFeatureKeys(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function toRsiRelease(row: {
  id: string;
  tenantId: string;
  userId: string;
  projectId: string;
  version: number;
  status: string;
  featureKeys: string;
  releaseDocPath: string | null;
  agentRunId: string | null;
  prUrl: string | null;
  error: string | null;
  startedAt: Date;
  finishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): StudioRsiReleaseRecord {
  return {
    id: row.id,
    tenantId: row.tenantId,
    userId: row.userId,
    projectId: row.projectId,
    version: row.version,
    status: row.status,
    featureKeys: parseFeatureKeys(row.featureKeys),
    releaseDocPath: row.releaseDocPath,
    agentRunId: row.agentRunId,
    prUrl: row.prUrl,
    error: row.error,
    startedAt: row.startedAt.toISOString(),
    finishedAt: row.finishedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function normalizeChoiceIds(answer: AnswerInput): string[] {
  if (answer.choiceIds && answer.choiceIds.length > 0) {
    return answer.choiceIds.filter((id) => id && id !== 'other');
  }
  if (answer.choiceId && answer.choiceId !== 'other') {
    return [answer.choiceId];
  }
  return [];
}

function serializeProjectPatch(
  patch: Parameters<DatabaseService['updateProject']>[2],
): Record<string, unknown> {
  const data: Record<string, unknown> = { ...patch };
  if (typeof patch.rsiLastRunAt === 'string') {
    data.rsiLastRunAt = new Date(patch.rsiLastRunAt);
  } else if (patch.rsiLastRunAt === null) {
    data.rsiLastRunAt = null;
  }
  if (typeof patch.rsiNextRunAt === 'string') {
    data.rsiNextRunAt = new Date(patch.rsiNextRunAt);
  } else if (patch.rsiNextRunAt === null) {
    data.rsiNextRunAt = null;
  }
  return data;
}

export const prismaDatabaseService: DatabaseService = {
  async createProject(context, input: CreateProjectInput) {
    try {
      const existing = await getPrisma().studioProject.findUnique({
        where: { tenantId_slug: { tenantId: context.tenantId, slug: input.slug } },
      });
      if (existing) return fail(`Slug "${input.slug}" already exists`);
      const row = await getPrisma().studioProject.create({
        data: {
          tenantId: context.tenantId,
          userId: context.userId,
          title: input.title,
          pitch: input.pitch,
          tier: input.tier,
          slug: input.slug,
          pgSchema: input.pgSchema,
          stage: 'intake',
          status: 'draft',
          recursiveSelfImprovement: Boolean(input.recursiveSelfImprovement),
          rsiTimezone: input.rsiTimezone?.trim() || 'UTC',
        },
      });
      return ok(toProject(row));
    } catch (error) {
      return fail(error instanceof Error ? error.message : 'Failed to create project');
    }
  },

  async listProjects(context) {
    const rows = await getPrisma().studioProject.findMany({
      where: { tenantId: context.tenantId },
      orderBy: { createdAt: 'desc' },
    });
    return ok(rows.map(toProject));
  },

  async listProjectsDueForRsi(nowIso) {
    const now = nowIso ? new Date(nowIso) : new Date();
    const rows = await getPrisma().studioProject.findMany({
      where: {
        recursiveSelfImprovement: true,
        stage: 'publish',
        status: { in: ['completed', 'awaiting_publish'] },
        OR: [{ rsiNextRunAt: null }, { rsiNextRunAt: { lte: now } }],
        NOT: { rsiStatus: 'running' },
      },
      orderBy: { rsiNextRunAt: 'asc' },
      take: 25,
    });
    return ok(rows.map(toProject));
  },

  async listProjectsWithRsiRunning() {
    const rows = await getPrisma().studioProject.findMany({
      where: {
        recursiveSelfImprovement: true,
        rsiStatus: 'running',
      },
      take: 50,
    });
    return ok(rows.map(toProject));
  },

  async listProjectsPublishing() {
    const rows = await getPrisma().studioProject.findMany({
      where: {
        stage: 'publish',
        status: 'publishing',
      },
      take: 50,
    });
    return ok(rows.map(toProject));
  },

  async getProject(context, projectId) {
    const row = await getPrisma().studioProject.findFirst({
      where: { id: projectId, tenantId: context.tenantId },
    });
    return row ? ok(toProject(row)) : fail('Project not found');
  },

  async getProjectBySlug(context, slug) {
    const row = await getPrisma().studioProject.findUnique({
      where: { tenantId_slug: { tenantId: context.tenantId, slug } },
    });
    return row ? ok(toProject(row)) : fail('Project not found');
  },

  async updateProject(context, projectId, patch) {
    const existing = await getPrisma().studioProject.findFirst({
      where: { id: projectId, tenantId: context.tenantId },
    });
    if (!existing) return fail('Project not found');
    const row = await getPrisma().studioProject.update({
      where: { id: projectId },
      data: serializeProjectPatch(patch),
    });
    return ok(toProject(row));
  },

  async saveAnswers(context, projectId, answers: AnswerInput[]) {
    const project = await getPrisma().studioProject.findFirst({
      where: { id: projectId, tenantId: context.tenantId },
    });
    if (!project) return fail('Project not found');

    await getPrisma().studioAnswer.deleteMany({
      where: { projectId, tenantId: context.tenantId },
    });

    const created = await getPrisma().$transaction(
      answers.map((answer) => {
        const choiceIds = normalizeChoiceIds(answer);
        return getPrisma().studioAnswer.create({
          data: {
            tenantId: context.tenantId,
            userId: context.userId,
            projectId,
            questionId: answer.questionId,
            choiceId: choiceIds.length > 0 ? choiceIds.join(',') : null,
            freeText: answer.freeText ?? null,
          },
        });
      }),
    );

    return ok(created.map(toAnswer));
  },

  async listAnswers(context, projectId) {
    const rows = await getPrisma().studioAnswer.findMany({
      where: { projectId, tenantId: context.tenantId },
    });
    return ok(rows.map(toAnswer));
  },

  async upsertArtifact(context, projectId, input) {
    const existing = await getPrisma().studioArtifact.findFirst({
      where: {
        projectId,
        tenantId: context.tenantId,
        kind: input.kind,
        path: input.path,
      },
    });
    if (existing) {
      const row = await getPrisma().studioArtifact.update({
        where: { id: existing.id },
        data: {
          content: input.content,
          commitSha: input.commitSha ?? existing.commitSha,
        },
      });
      return ok(toArtifact(row));
    }
    const row = await getPrisma().studioArtifact.create({
      data: {
        tenantId: context.tenantId,
        userId: context.userId,
        projectId,
        kind: input.kind,
        path: input.path,
        content: input.content,
        commitSha: input.commitSha ?? null,
      },
    });
    return ok(toArtifact(row));
  },

  async listArtifacts(context, projectId) {
    const rows = await getPrisma().studioArtifact.findMany({
      where: { projectId, tenantId: context.tenantId },
    });
    return ok(rows.map(toArtifact));
  },

  async createAgentRun(context, projectId, input) {
    const row = await getPrisma().studioAgentRun.create({
      data: {
        tenantId: context.tenantId,
        userId: context.userId,
        projectId,
        stage: input.stage,
        cursorAgentId: input.cursorAgentId ?? null,
        runId: input.runId ?? null,
        status: input.status ?? 'pending',
        promptHash: input.promptHash ?? null,
      },
    });
    return ok(toAgentRun(row));
  },

  async updateAgentRun(context, id, patch) {
    const existing = await getPrisma().studioAgentRun.findFirst({
      where: { id, tenantId: context.tenantId },
    });
    if (!existing) return fail('Agent run not found');
    const row = await getPrisma().studioAgentRun.update({
      where: { id },
      data: patch,
    });
    return ok(toAgentRun(row));
  },

  async listAgentRuns(context, projectId) {
    const rows = await getPrisma().studioAgentRun.findMany({
      where: { projectId, tenantId: context.tenantId },
      orderBy: { createdAt: 'desc' },
    });
    return ok(rows.map(toAgentRun));
  },

  async replaceBuildTasks(context, projectId, tasks) {
    await getPrisma().studioBuildTask.deleteMany({
      where: { projectId, tenantId: context.tenantId },
    });
    const created = await getPrisma().$transaction(
      tasks.map((task, index) =>
        getPrisma().studioBuildTask.create({
          data: {
            tenantId: context.tenantId,
            userId: context.userId,
            projectId,
            taskKey: task.taskKey,
            title: task.title,
            ownerAgent: task.ownerAgent ?? null,
            status: task.status ?? 'pending',
            sortOrder: task.sortOrder ?? index,
          },
        }),
      ),
    );
    return ok(created.map(toBuildTask));
  },

  async updateBuildTask(context, projectId, taskKey, patch) {
    const existing = await getPrisma().studioBuildTask.findFirst({
      where: { projectId, taskKey, tenantId: context.tenantId },
    });
    if (!existing) return fail('Build task not found');
    const row = await getPrisma().studioBuildTask.update({
      where: { id: existing.id },
      data: patch,
    });
    return ok(toBuildTask(row));
  },

  async listBuildTasks(context, projectId) {
    const rows = await getPrisma().studioBuildTask.findMany({
      where: { projectId, tenantId: context.tenantId },
      orderBy: { sortOrder: 'asc' },
    });
    return ok(rows.map(toBuildTask));
  },

  async listFeatures(context, projectId) {
    const rows = await getPrisma().studioFeature.findMany({
      where: { projectId, tenantId: context.tenantId },
      orderBy: [{ priority: 'desc' }, { sortOrder: 'asc' }],
    });
    return ok(rows.map(toFeature));
  },

  async replaceFeatures(context, projectId, features: FeatureInput[]) {
    await getPrisma().studioFeature.deleteMany({
      where: { projectId, tenantId: context.tenantId },
    });
    const created = await getPrisma().$transaction(
      features.map((feature, index) =>
        getPrisma().studioFeature.create({
          data: {
            tenantId: context.tenantId,
            userId: context.userId,
            projectId,
            featureKey: feature.featureKey,
            title: feature.title,
            description: feature.description ?? '',
            status: feature.status ?? 'pending',
            priority: feature.priority ?? 0,
            sortOrder: feature.sortOrder ?? index,
            releaseId: feature.releaseId ?? null,
          },
        }),
      ),
    );
    return ok(created.map(toFeature));
  },

  async updateFeature(context, projectId, featureKey, patch) {
    const existing = await getPrisma().studioFeature.findFirst({
      where: { projectId, featureKey, tenantId: context.tenantId },
    });
    if (!existing) return fail('Feature not found');
    const row = await getPrisma().studioFeature.update({
      where: { id: existing.id },
      data: patch,
    });
    return ok(toFeature(row));
  },

  async createRsiRelease(context, projectId, input) {
    const row = await getPrisma().studioRsiRelease.create({
      data: {
        tenantId: context.tenantId,
        userId: context.userId,
        projectId,
        version: input.version,
        status: input.status ?? 'pending',
        featureKeys: JSON.stringify(input.featureKeys),
        releaseDocPath: input.releaseDocPath ?? null,
      },
    });
    return ok(toRsiRelease(row));
  },

  async updateRsiRelease(context, releaseId, patch) {
    const existing = await getPrisma().studioRsiRelease.findFirst({
      where: { id: releaseId, tenantId: context.tenantId },
    });
    if (!existing) return fail('RSI release not found');
    const data: Record<string, unknown> = { ...patch };
    if (patch.featureKeys) data.featureKeys = JSON.stringify(patch.featureKeys);
    if (typeof patch.finishedAt === 'string') data.finishedAt = new Date(patch.finishedAt);
    else if (patch.finishedAt === null) data.finishedAt = null;
    const row = await getPrisma().studioRsiRelease.update({
      where: { id: releaseId },
      data,
    });
    return ok(toRsiRelease(row));
  },

  async listRsiReleases(context, projectId) {
    const rows = await getPrisma().studioRsiRelease.findMany({
      where: { projectId, tenantId: context.tenantId },
      orderBy: { version: 'desc' },
    });
    return ok(rows.map(toRsiRelease));
  },
};

/** Exposed for tests / health checks. */
export function resetPrismaClientCache(): void {
  prisma = undefined;
}
