import { randomUUID } from 'node:crypto';
import type {
  AnswerInput,
  CreateProjectInput,
  DatabaseResponse,
  DatabaseService,
  FeatureInput,
  SecurityContext,
  StudioAgentRunRecord,
  StudioAnswerRecord,
  StudioArtifactRecord,
  StudioBuildTaskRecord,
  StudioFeatureRecord,
  StudioProjectRecord,
  StudioRsiReleaseRecord,
} from './types';

type MemoryStore = {
  projects: StudioProjectRecord[];
  answers: StudioAnswerRecord[];
  artifacts: StudioArtifactRecord[];
  agentRuns: StudioAgentRunRecord[];
  buildTasks: StudioBuildTaskRecord[];
  features: StudioFeatureRecord[];
  rsiReleases: StudioRsiReleaseRecord[];
};

const globalStore = globalThis as typeof globalThis & {
  __genticStudioMemory?: MemoryStore;
};

function store(): MemoryStore {
  if (!globalStore.__genticStudioMemory) {
    globalStore.__genticStudioMemory = {
      projects: [],
      answers: [],
      artifacts: [],
      agentRuns: [],
      buildTasks: [],
      features: [],
      rsiReleases: [],
    };
  }
  const s = globalStore.__genticStudioMemory;
  if (!s.features) s.features = [];
  if (!s.rsiReleases) s.rsiReleases = [];
  return s;
}

function now(): string {
  return new Date().toISOString();
}

function ok<T>(data: T): DatabaseResponse<T> {
  return { success: true, data };
}

function fail(error: string): DatabaseResponse<never> {
  return { success: false, error };
}

function newId(): string {
  return randomUUID().replace(/-/g, '').slice(0, 24);
}

export function resetStudioMemoryForTests(): void {
  const s = store();
  s.projects.length = 0;
  s.answers.length = 0;
  s.artifacts.length = 0;
  s.agentRuns.length = 0;
  s.buildTasks.length = 0;
  s.features.length = 0;
  s.rsiReleases.length = 0;
}

export const memoryDatabaseService: DatabaseService = {
  async createProject(context, input: CreateProjectInput) {
    const existing = store().projects.find(
      (p) => p.tenantId === context.tenantId && p.slug === input.slug,
    );
    if (existing) return fail(`Slug "${input.slug}" already exists`);
    const ts = now();
    const row: StudioProjectRecord = {
      id: newId(),
      tenantId: context.tenantId,
      userId: context.userId,
      title: input.title,
      pitch: input.pitch,
      tier: input.tier,
      slug: input.slug,
      githubRepo: null,
      githubUrl: null,
      pgSchema: input.pgSchema,
      stage: 'intake',
      status: 'draft',
      platformAccessToken: null,
      platformTenantId: null,
      vercelProjectId: null,
      vercelDeploymentId: null,
      vercelDeploymentUrl: null,
      vercelAppUrl: null,
      vercelDeploymentStatus: null,
      recursiveSelfImprovement: Boolean(input.recursiveSelfImprovement),
      rsiTimezone: input.rsiTimezone?.trim() || 'UTC',
      rsiReleaseVersion: 0,
      rsiStatus: null,
      rsiLastError: null,
      rsiLastRunAt: null,
      rsiNextRunAt: null,
      createdAt: ts,
      updatedAt: ts,
    };
    store().projects.push(row);
    return ok(row);
  },

  async listProjects(context) {
    return ok(
      store()
        .projects.filter((p) => p.tenantId === context.tenantId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  },

  async listProjectsDueForRsi(nowIso) {
    const nowMs = Date.parse(nowIso || now());
    return ok(
      store()
        .projects.filter((p) => {
          if (!p.recursiveSelfImprovement) return false;
          if (p.stage !== 'publish') return false;
          if (p.status !== 'completed' && p.status !== 'awaiting_publish') return false;
          if (p.rsiStatus === 'running') return false;
          if (!p.rsiNextRunAt) return true;
          return Date.parse(p.rsiNextRunAt) <= nowMs;
        })
        .sort((a, b) => (a.rsiNextRunAt || '').localeCompare(b.rsiNextRunAt || ''))
        .slice(0, 25),
    );
  },

  async listProjectsWithRsiRunning() {
    return ok(
      store()
        .projects.filter((p) => p.recursiveSelfImprovement && p.rsiStatus === 'running')
        .slice(0, 50),
    );
  },

  async listProjectsPublishing() {
    return ok(
      store()
        .projects.filter((p) => p.stage === 'publish' && p.status === 'publishing')
        .slice(0, 50),
    );
  },

  async getProject(context, projectId) {
    const row = store().projects.find(
      (p) => p.id === projectId && p.tenantId === context.tenantId,
    );
    return row ? ok(row) : fail('Project not found');
  },

  async getProjectBySlug(context, slug) {
    const row = store().projects.find((p) => p.tenantId === context.tenantId && p.slug === slug);
    return row ? ok(row) : fail('Project not found');
  },

  async updateProject(context, projectId, patch) {
    const row = store().projects.find(
      (p) => p.id === projectId && p.tenantId === context.tenantId,
    );
    if (!row) return fail('Project not found');
    Object.assign(row, patch, { updatedAt: now() });
    return ok({ ...row });
  },

  async saveAnswers(context, projectId, answers: AnswerInput[]) {
    const project = store().projects.find(
      (p) => p.id === projectId && p.tenantId === context.tenantId,
    );
    if (!project) return fail('Project not found');
    store().answers = store().answers.filter((a) => a.projectId !== projectId);
    const rows: StudioAnswerRecord[] = answers.map((answer) => {
      const choiceIds =
        answer.choiceIds && answer.choiceIds.length > 0
          ? answer.choiceIds.filter((id) => id && id !== 'other')
          : answer.choiceId && answer.choiceId !== 'other'
            ? [answer.choiceId]
            : [];
      return {
        id: newId(),
        tenantId: context.tenantId,
        userId: context.userId,
        projectId,
        questionId: answer.questionId,
        choiceId: choiceIds.length > 0 ? choiceIds.join(',') : null,
        choiceIds,
        freeText: answer.freeText ?? null,
        createdAt: now(),
      };
    });
    store().answers.push(...rows);
    return ok(rows);
  },

  async listAnswers(context, projectId) {
    return ok(
      store().answers.filter((a) => a.projectId === projectId && a.tenantId === context.tenantId),
    );
  },

  async upsertArtifact(context, projectId, input) {
    const existing = store().artifacts.find(
      (a) =>
        a.projectId === projectId &&
        a.tenantId === context.tenantId &&
        a.kind === input.kind &&
        a.path === input.path,
    );
    const ts = now();
    if (existing) {
      existing.content = input.content;
      existing.commitSha = input.commitSha ?? existing.commitSha;
      existing.updatedAt = ts;
      return ok({ ...existing });
    }
    const row: StudioArtifactRecord = {
      id: newId(),
      tenantId: context.tenantId,
      userId: context.userId,
      projectId,
      kind: input.kind,
      path: input.path,
      content: input.content,
      commitSha: input.commitSha ?? null,
      createdAt: ts,
      updatedAt: ts,
    };
    store().artifacts.push(row);
    return ok(row);
  },

  async listArtifacts(context, projectId) {
    return ok(
      store().artifacts.filter((a) => a.projectId === projectId && a.tenantId === context.tenantId),
    );
  },

  async createAgentRun(context, projectId, input) {
    const ts = now();
    const row: StudioAgentRunRecord = {
      id: newId(),
      tenantId: context.tenantId,
      userId: context.userId,
      projectId,
      stage: input.stage,
      cursorAgentId: input.cursorAgentId ?? null,
      runId: input.runId ?? null,
      status: input.status ?? 'pending',
      promptHash: input.promptHash ?? null,
      error: null,
      prUrl: null,
      createdAt: ts,
      updatedAt: ts,
    };
    store().agentRuns.push(row);
    return ok(row);
  },

  async updateAgentRun(context, id, patch) {
    const row = store().agentRuns.find((r) => r.id === id && r.tenantId === context.tenantId);
    if (!row) return fail('Agent run not found');
    Object.assign(row, patch, { updatedAt: now() });
    return ok({ ...row });
  },

  async listAgentRuns(context, projectId) {
    return ok(
      store()
        .agentRuns.filter((r) => r.projectId === projectId && r.tenantId === context.tenantId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  },

  async replaceBuildTasks(context, projectId, tasks) {
    store().buildTasks = store().buildTasks.filter((t) => t.projectId !== projectId);
    const ts = now();
    const rows: StudioBuildTaskRecord[] = tasks.map((task, index) => ({
      id: newId(),
      tenantId: context.tenantId,
      userId: context.userId,
      projectId,
      taskKey: task.taskKey,
      title: task.title,
      ownerAgent: task.ownerAgent ?? null,
      status: task.status ?? 'pending',
      sortOrder: task.sortOrder ?? index,
      agentRunId: null,
      prUrl: null,
      createdAt: ts,
      updatedAt: ts,
    }));
    store().buildTasks.push(...rows);
    return ok(rows);
  },

  async updateBuildTask(context, projectId, taskKey, patch) {
    const row = store().buildTasks.find(
      (t) => t.projectId === projectId && t.taskKey === taskKey && t.tenantId === context.tenantId,
    );
    if (!row) return fail('Build task not found');
    Object.assign(row, patch, { updatedAt: now() });
    return ok({ ...row });
  },

  async listBuildTasks(context, projectId) {
    return ok(
      store()
        .buildTasks.filter((t) => t.projectId === projectId && t.tenantId === context.tenantId)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    );
  },

  async listFeatures(context, projectId) {
    return ok(
      store()
        .features.filter((f) => f.projectId === projectId && f.tenantId === context.tenantId)
        .sort((a, b) => b.priority - a.priority || a.sortOrder - b.sortOrder),
    );
  },

  async replaceFeatures(context: SecurityContext, projectId, features: FeatureInput[]) {
    store().features = store().features.filter((f) => f.projectId !== projectId);
    const ts = now();
    const rows: StudioFeatureRecord[] = features.map((feature, index) => ({
      id: newId(),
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
      createdAt: ts,
      updatedAt: ts,
    }));
    store().features.push(...rows);
    return ok(rows);
  },

  async updateFeature(context, projectId, featureKey, patch) {
    const row = store().features.find(
      (f) =>
        f.projectId === projectId &&
        f.featureKey === featureKey &&
        f.tenantId === context.tenantId,
    );
    if (!row) return fail('Feature not found');
    Object.assign(row, patch, { updatedAt: now() });
    return ok({ ...row });
  },

  async createRsiRelease(context, projectId, input) {
    const ts = now();
    const row: StudioRsiReleaseRecord = {
      id: newId(),
      tenantId: context.tenantId,
      userId: context.userId,
      projectId,
      version: input.version,
      status: input.status ?? 'pending',
      featureKeys: [...input.featureKeys],
      releaseDocPath: input.releaseDocPath ?? null,
      agentRunId: null,
      prUrl: null,
      error: null,
      startedAt: ts,
      finishedAt: null,
      createdAt: ts,
      updatedAt: ts,
    };
    store().rsiReleases.push(row);
    return ok(row);
  },

  async updateRsiRelease(context, releaseId, patch) {
    const row = store().rsiReleases.find(
      (r) => r.id === releaseId && r.tenantId === context.tenantId,
    );
    if (!row) return fail('RSI release not found');
    Object.assign(row, patch, { updatedAt: now() });
    return ok({ ...row });
  },

  async listRsiReleases(context, projectId) {
    return ok(
      store()
        .rsiReleases.filter((r) => r.projectId === projectId && r.tenantId === context.tenantId)
        .sort((a, b) => b.version - a.version),
    );
  },
};
