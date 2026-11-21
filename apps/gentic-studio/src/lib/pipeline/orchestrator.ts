import {
  buildArchitecturePrompt,
  buildBuildPlanPrompt,
  buildDbContractPrompt,
  buildDesignDocsPrompt,
  buildImplementPrompt,
  buildPrdPrompt,
  buildTestSpecsPrompt,
} from '@/cms/prompts';
import { PIPELINE_STAGES, type PipelineStage } from '@/lib/constants';
import {
  getDatabaseService,
  type SecurityContext,
  type StudioAgentRunRecord,
  type StudioProjectRecord,
} from '@/lib/db';
import {
  ORPHAN_AGENT_RUN_MS,
  fetchCloudAgentStatus,
  hashPrompt,
  isPersistedCursorAgentId,
  launchCloudAgent,
  type CloudAgentLaunchResult,
} from '@/lib/cursor/client';
import { isDryRun } from '@/lib/db/config';
import { scaffoldGithubRepo } from '@/lib/github/scaffold';
import { maybeMergeAgentPullRequest } from '@/lib/github/pr-merge';
import { buildCloudAgentEnv, provisionPlatformTenant } from '@/lib/platform/provision';
import { triggerVercelPublish } from '@/lib/platform/publish';
import { fetchVercelDeploymentStatus } from '@/lib/platform/deployment-status';

type AdvanceResult = { project: StudioProjectRecord; message: string };

async function mergeBeforeAdvance(
  project: StudioProjectRecord,
  result: { prUrl?: string | null; resultText?: string; dryRun?: boolean },
  dryRun: boolean,
): Promise<string | null> {
  const merge = await maybeMergeAgentPullRequest({
    repoUrl: project.githubUrl,
    githubRepo: project.githubRepo,
    prUrl: result.prUrl,
    resultText: result.resultText,
    dryRun: dryRun || Boolean(result.dryRun),
  });
  if (merge.skipped && !merge.merged) return merge.message;
  return merge.message;
}

function isStaleOrphanRun(run: StudioAgentRunRecord, now = Date.now()): boolean {
  const created = Date.parse(run.createdAt);
  if (!Number.isFinite(created)) return true;
  return now - created >= ORPHAN_AGENT_RUN_MS;
}

async function cancelOrphanAgentRun(
  context: SecurityContext,
  run: StudioAgentRunRecord,
  reason: string,
): Promise<void> {
  const db = getDatabaseService();
  await db.updateAgentRun(context, run.id, {
    status: 'error',
    error: reason,
  });
}

/**
 * If this stage already has a running agent row, sync it with Cursor (or clear orphans)
 * instead of launching a duplicate.
 */
async function reconcileRunningAgentRun(
  context: SecurityContext,
  projectId: string,
  project: StudioProjectRecord,
  stage: string,
  dryRun: boolean,
): Promise<AdvanceResult | 'cleared' | null> {
  const db = getDatabaseService();
  const existingRuns = (await db.listAgentRuns(context, projectId)).data || [];
  const running = existingRuns.find((r) => r.stage === stage && r.status === 'running');
  if (!running) return null;

  if (!isPersistedCursorAgentId(running.cursorAgentId)) {
    if (!isStaleOrphanRun(running)) {
      return {
        project,
        message: `${stage} launch in progress (waiting for Cursor agent id). Polling…`,
      };
    }
    await cancelOrphanAgentRun(
      context,
      running,
      'Cancelled — stuck running with no Cursor agent id (Studio request likely timed out during launch). Re-launch.',
    );
    await db.updateProject(context, projectId, { status: stage === 'implement' ? 'ready' : 'running' });
    return 'cleared';
  }

  if (dryRun) {
    return {
      project,
      message: `${stage} already running (${running.cursorAgentId}).`,
    };
  }

  const status = await fetchCloudAgentStatus(running.cursorAgentId!);
  await db.updateAgentRun(context, running.id, {
    status: status.status === 'running' ? 'running' : status.status,
    cursorAgentId: status.agentId,
    runId: status.runId,
    error: status.error ?? null,
    prUrl: status.prUrl ?? running.prUrl,
  });

  if (status.status === 'running') {
    return {
      project,
      message: `${stage} Cloud Agent still running (${status.agentId}). Polling…`,
    };
  }

  if (status.status === 'error') {
    await db.updateProject(context, projectId, { status: 'failed' });
    throw new Error(status.error || `${stage} failed`);
  }

  return finalizeCloudAgentStage(context, projectId, project, stage, status, dryRun);
}

async function finalizeCloudAgentStage(
  context: SecurityContext,
  projectId: string,
  project: StudioProjectRecord,
  stage: string,
  result: CloudAgentLaunchResult,
  dryRun: boolean,
): Promise<AdvanceResult> {
  const db = getDatabaseService();
  const mergeNote = await mergeBeforeAdvance(project, result, dryRun);

  if (stage === 'research') {
    await db.updateProject(context, projectId, { stage: 'architecture', status: 'running' });
    return {
      project: { ...project, stage: 'architecture', status: 'running' },
      message: mergeNote ? `Research stage complete — ${mergeNote}` : 'Research stage complete',
    };
  }

  if (stage === 'architecture') {
    await db.upsertArtifact(context, projectId, {
      kind: 'architecture',
      path: `docs/architecture/${project.slug}-Architecture.md`,
      content: `# ${project.title} Architecture\n\nAgent-native architecture for tier ${project.tier}.\n\nSchema: \`${project.pgSchema}\`\n`,
    });
    await db.updateProject(context, projectId, { stage: 'db_contract', status: 'running' });
    return {
      project: { ...project, stage: 'db_contract', status: 'running' },
      message: mergeNote ? `Architecture stage complete — ${mergeNote}` : 'Architecture stage complete',
    };
  }

  if (stage === 'db_contract') {
    await db.upsertArtifact(context, projectId, {
      kind: 'db_contract',
      path: 'docs/architecture/DB-Contract.md',
      content: `# DB Contract\n\nDedicated schema: \`${project.pgSchema}\`\nShared Postgres via platform thin client.\n`,
    });
    await db.updateProject(context, projectId, { stage: 'build_plan', status: 'running' });
    return {
      project: { ...project, stage: 'build_plan', status: 'running' },
      message: mergeNote ? `DB contract stage complete — ${mergeNote}` : 'DB contract stage complete',
    };
  }

  if (stage === 'build_plan') {
    const tasks = [
      { taskKey: 'agents-spec', title: 'Finalize agents.spec.json', ownerAgent: 'arch', status: 'done' },
      { taskKey: 'knowledge-spec', title: 'Finalize knowledge.spec.json', ownerAgent: 'arch', status: 'done' },
      { taskKey: 'tools-spec', title: 'Finalize tools.spec.json', ownerAgent: 'arch', status: 'done' },
      { taskKey: 'workflows-spec', title: 'Finalize workflows.spec.json', ownerAgent: 'arch', status: 'done' },
      { taskKey: 'prisma-schema', title: `Prisma schema ${project.pgSchema}`, ownerAgent: 'impl', status: 'pending' },
      { taskKey: 'agent-runtime-ui', title: 'Agent chat / runtime UI', ownerAgent: 'impl', status: 'pending' },
      { taskKey: 'platform-wiring', title: 'Wire agent/knowledge/workflow/memory platform APIs', ownerAgent: 'impl', status: 'pending' },
      { taskKey: 'design-docs', title: 'Feature design docs', ownerAgent: 'docs', status: 'pending' },
      { taskKey: 'test-specs', title: 'Feature test specs', ownerAgent: 'qa', status: 'pending' },
      { taskKey: 'implement-mvp', title: 'Implement MVP vertical slice via Cloud Agent', ownerAgent: 'impl', status: 'pending' },
    ];
    const json = JSON.stringify(tasks, null, 2);
    await db.upsertArtifact(context, projectId, {
      kind: 'build_plan_json',
      path: 'docs/progress/build-plan.json',
      content: json,
    });
    await db.upsertArtifact(context, projectId, {
      kind: 'build_plan',
      path: 'docs/progress/build-plan.md',
      content:
        `| TaskKey | Title | OwnerAgent | Status |\n|---|---|---|---|\n` +
        tasks.map((t) => `| ${t.taskKey} | ${t.title} | ${t.ownerAgent} | ${t.status} |`).join('\n'),
    });
    await db.replaceBuildTasks(context, projectId, tasks);
    await db.updateProject(context, projectId, { stage: 'design_docs', status: 'running' });
    return {
      project: { ...project, stage: 'design_docs', status: 'running' },
      message: mergeNote ? `Build plan created — ${mergeNote}` : 'Build plan created',
    };
  }

  if (stage === 'design_docs') {
    await db.upsertArtifact(context, projectId, {
      kind: 'design_doc',
      path: 'docs/design-docs/F1-Agent-Runtime.md',
      content: `# F1 Agent Runtime\n\nDesign for agent + knowledge + tools + workflows binding.\n`,
    });
    await db.updateBuildTask(context, projectId, 'design-docs', { status: 'done' });
    await db.updateProject(context, projectId, { stage: 'test_specs', status: 'running' });
    return {
      project: { ...project, stage: 'test_specs', status: 'running' },
      message: mergeNote ? `Design docs drafted — ${mergeNote}` : 'Design docs drafted',
    };
  }

  if (stage === 'test_specs') {
    await db.upsertArtifact(context, projectId, {
      kind: 'test_spec',
      path: 'docs/testing/agent-runtime-test-spec.md',
      content: `# Agent runtime tests\n\n- Unit: tool registry\n- Integration: platform agent/knowledge/workflow\n- E2E: chat + workflow happy path\n`,
    });
    await db.updateBuildTask(context, projectId, 'test-specs', { status: 'done' });
    await db.updateProject(context, projectId, { stage: 'implement', status: 'ready' });
    return {
      project: { ...project, stage: 'implement', status: 'ready' },
      message: mergeNote
        ? `Test specs drafted — ${mergeNote}. Launch Build app when ready.`
        : 'Test specs drafted — click Run to launch Build app',
    };
  }

  if (stage === 'implement') {
    await db.updateBuildTask(context, projectId, 'implement-mvp', { status: 'done' });
    await db.updateBuildTask(context, projectId, 'prisma-schema', { status: 'done' });
    await db.updateBuildTask(context, projectId, 'agent-runtime-ui', { status: 'done' });
    await db.updateBuildTask(context, projectId, 'platform-wiring', { status: 'done' });
    await db.updateProject(context, projectId, { stage: 'publish', status: 'awaiting_publish' });
    const base = result.dryRun
      ? 'Implement simulated — awaiting manual publish'
      : `Implement Cloud Agent finished (${result.agentId}) — awaiting manual publish`;
    return {
      project: { ...project, stage: 'publish', status: 'awaiting_publish' },
      message: mergeNote ? `${base} — ${mergeNote}` : base,
    };
  }

  throw new Error(`Unknown cloud agent stage: ${stage}`);
}

async function launchStageCloudAgent(
  context: SecurityContext,
  projectId: string,
  project: StudioProjectRecord,
  stage: string,
  prompt: string,
  env: Record<string, string>,
  dryRun: boolean,
): Promise<AdvanceResult> {
  const db = getDatabaseService();
  const repoUrl = project.githubUrl || `https://github.com/gentic-ai/${project.slug}`;
  const runRow = await db.createAgentRun(context, projectId, {
    stage,
    status: 'running',
    promptHash: hashPrompt(prompt),
  });
  const runId = runRow.data?.id;

  const result = await launchCloudAgent(
    { repoUrl, prompt, env, stage },
    {
      dryRun,
      onStarted: async ({ agentId, runId: cursorRunId }) => {
        if (!runId) return;
        await db.updateAgentRun(context, runId, {
          status: 'running',
          cursorAgentId: agentId,
          runId: cursorRunId,
        });
      },
    },
  );

  if (runId) {
    await db.updateAgentRun(context, runId, {
      status: result.status === 'running' ? 'running' : result.status,
      cursorAgentId: result.agentId,
      runId: result.runId,
      error: result.error ?? null,
      prUrl: result.prUrl ?? null,
    });
  }

  if (result.status === 'error') {
    await db.updateProject(context, projectId, { status: 'failed' });
    throw new Error(result.error || `${stage} failed`);
  }

  if (result.status === 'running') {
    await db.updateProject(context, projectId, { status: 'running' });
    return {
      project: { ...project, status: 'running' },
      message: `${stage} Cloud Agent launched (${result.agentId}) — waiting for completion (Studio will poll).`,
    };
  }

  return finalizeCloudAgentStage(context, projectId, project, stage, result, dryRun);
}

function defaultAgentsSpec(project: StudioProjectRecord): string {
  return JSON.stringify(
    {
      version: 1,
      agents: [
        {
          id: 'primary',
          name: `${project.title} Agent`,
          role: 'primary',
          knowledgeSourceIds: ['default-collection'],
          toolIds: ['tenant-db', 'memory-query'],
          workflowIds: ['main-flow'],
        },
      ],
    },
    null,
    2,
  );
}

function defaultKnowledgeSpec(project: StudioProjectRecord): string {
  return JSON.stringify(
    {
      version: 1,
      collections: [
        {
          id: 'default-collection',
          name: `${project.title} Knowledge`,
          crawlMode: 'BASIC',
          sources: [],
        },
      ],
    },
    null,
    2,
  );
}

function defaultToolsSpec(): string {
  return JSON.stringify(
    {
      version: 1,
      tools: [
        { id: 'tenant-db', type: 'platform-db', description: 'Tenant-scoped DB ops' },
        { id: 'memory-query', type: 'platform-memory', description: 'Agent memory query' },
      ],
    },
    null,
    2,
  );
}

function defaultWorkflowsSpec(project: StudioProjectRecord): string {
  return JSON.stringify(
    {
      version: 1,
      workflows: [
        {
          id: 'main-flow',
          name: `${project.title} Main Flow`,
          trigger: 'manual',
          steps: [{ id: 'agent-turn', type: 'agent', agentId: 'primary' }],
        },
      ],
    },
    null,
    2,
  );
}

function defaultPrd(project: StudioProjectRecord): string {
  return `# ${project.title} — PRD

## Problem & users
${project.pitch}

## Agent map
- Primary agent for ${project.tier} delivery (see docs/agents/agents.spec.json)

## Knowledge sources
- Default collection (see docs/knowledge/knowledge.spec.json)

## Tools & integrations
- Platform DB + memory tools (see docs/tools/tools.spec.json)

## Workflows
- Main durable flow (see docs/workflows/workflows.spec.json)

## In-scope / out-of-scope
Tier: ${project.tier}. Schema: \`${project.pgSchema}\`.

## MVP cut / Risks / Success metrics
To be refined by research agent.
`;
}

function nextStage(current: PipelineStage): PipelineStage | null {
  const idx = PIPELINE_STAGES.indexOf(current);
  if (idx < 0 || idx >= PIPELINE_STAGES.length - 1) return null;
  return PIPELINE_STAGES[idx + 1];
}

function parseBuildPlanJson(content: string): Array<{
  taskKey: string;
  title: string;
  ownerAgent?: string;
  status?: string;
}> {
  try {
    const parsed = JSON.parse(content) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((row) => row as Record<string, unknown>)
      .filter((row) => typeof row.taskKey === 'string' && typeof row.title === 'string')
      .map((row) => ({
        taskKey: String(row.taskKey),
        title: String(row.title),
        ownerAgent: typeof row.ownerAgent === 'string' ? row.ownerAgent : undefined,
        status: typeof row.status === 'string' ? row.status : 'pending',
      }));
  } catch {
    return [];
  }
}

export async function advancePipeline(
  context: SecurityContext,
  projectId: string,
): Promise<{ project: StudioProjectRecord; message: string }> {
  const db = getDatabaseService();
  const dryRun = isDryRun();
  const projectRes = await db.getProject(context, projectId);
  if (!projectRes.success || !projectRes.data) {
    throw new Error(projectRes.error || 'Project not found');
  }
  let project = projectRes.data;
  const answers = (await db.listAnswers(context, projectId)).data || [];

  // Intake is complete when advancing from intake → scaffold first (repo before agents)
  if (project.stage === 'intake') {
    await db.updateProject(context, projectId, { stage: 'scaffold', status: 'running' });
    project = { ...project, stage: 'scaffold', status: 'running' };
  }

  // In-flight projects that reached research before the reorder still need a repo
  if (project.stage === 'research' && !project.githubUrl) {
    await db.updateProject(context, projectId, { stage: 'scaffold', status: 'running' });
    project = { ...project, stage: 'scaffold', status: 'running' };
  }

  const stage = project.stage;

  if (stage === 'scaffold') {
    // Retry after a prior sync failure (GitHub/platform) must leave "running" while we work.
    if (project.status === 'failed') {
      await db.updateProject(context, projectId, { status: 'running' });
      project = { ...project, status: 'running' };
    }

    try {
      if (!project.platformAccessToken) {
        const provisioned = await provisionPlatformTenant({
          slug: project.slug,
          schemaName: project.pgSchema,
          ownerUserId: context.userId,
          dryRun,
        });
        await db.updateProject(context, projectId, {
          platformAccessToken: provisioned.accessToken,
          platformTenantId: provisioned.tenantId,
        });
        project = {
          ...project,
          platformAccessToken: provisioned.accessToken,
          platformTenantId: provisioned.tenantId,
        };
      }

      const existingArtifacts = (await db.listArtifacts(context, projectId)).data || [];
      const seededPrd = existingArtifacts.find(
        (a) => a.kind === 'prd' && a.path === 'docs/product/PRD.md' && a.content.trim().length > 40,
      );
      const launchOsMeta = existingArtifacts.find(
        (a) => a.path === 'docs/product/launchos-mvp-meta.json',
      );
      const preferSeededPrd = Boolean(seededPrd || launchOsMeta);
      const prd = preferSeededPrd && seededPrd ? seededPrd.content : defaultPrd(project);
      const agentsSpec = defaultAgentsSpec(project);
      const knowledgeSpec = defaultKnowledgeSpec(project);
      const toolsSpec = defaultToolsSpec();
      const workflowsSpec = defaultWorkflowsSpec(project);

      await db.upsertArtifact(context, projectId, {
        kind: 'prd',
        path: 'docs/product/PRD.md',
        content: prd,
      });
      await db.upsertArtifact(context, projectId, {
        kind: 'agents_spec',
        path: 'docs/agents/agents.spec.json',
        content: agentsSpec,
      });
      await db.upsertArtifact(context, projectId, {
        kind: 'knowledge_spec',
        path: 'docs/knowledge/knowledge.spec.json',
        content: knowledgeSpec,
      });
      await db.upsertArtifact(context, projectId, {
        kind: 'tools_spec',
        path: 'docs/tools/tools.spec.json',
        content: toolsSpec,
      });
      await db.upsertArtifact(context, projectId, {
        kind: 'workflows_spec',
        path: 'docs/workflows/workflows.spec.json',
        content: workflowsSpec,
      });

      const scaffolded = await scaffoldGithubRepo(
        {
          slug: project.slug,
          title: project.title,
          pgSchema: project.pgSchema,
          prdMarkdown: prd,
          agentsSpecJson: agentsSpec,
          knowledgeSpecJson: knowledgeSpec,
          toolsSpecJson: toolsSpec,
          workflowsSpecJson: workflowsSpec,
        },
        { dryRun },
      );
      await db.updateProject(context, projectId, {
        githubRepo: scaffolded.repo,
        githubUrl: scaffolded.url,
        stage: 'research',
        status: 'running',
      });
      return {
        project: {
          ...project,
          githubRepo: scaffolded.repo,
          githubUrl: scaffolded.url,
          stage: 'research',
          status: 'running',
        },
        message: `Scaffolded ${scaffolded.repo}${scaffolded.dryRun ? ' (dry-run)' : ''}`,
      };
    } catch (error) {
      // Sync scaffold used to leave status=running forever on GitHub/platform errors,
      // which made the Studio UI spin on "Scaffold repo…" with no Retry action.
      await db.updateProject(context, projectId, { status: 'failed' });
      throw error instanceof Error ? error : new Error('Scaffold failed');
    }
  }

  if (stage === 'research') {
    const reconciled = await reconcileRunningAgentRun(
      context,
      projectId,
      project,
      'research',
      dryRun,
    );
    if (reconciled && reconciled !== 'cleared') return reconciled;

    const prompt = buildPrdPrompt(project, answers);

    if (!project.platformAccessToken) {
      const provisioned = await provisionPlatformTenant({
        slug: project.slug,
        schemaName: project.pgSchema,
        ownerUserId: context.userId,
        dryRun,
      });
      await db.updateProject(context, projectId, {
        platformAccessToken: provisioned.accessToken,
        platformTenantId: provisioned.tenantId,
      });
      project = {
        ...project,
        platformAccessToken: provisioned.accessToken,
        platformTenantId: provisioned.tenantId,
      };
    }

    const env = buildCloudAgentEnv({
      slug: project.slug,
      schemaName: project.pgSchema,
      accessToken: project.platformAccessToken!,
      baseUrl: process.env.GENTIC_PLATFORM_BASE_URL?.trim() || 'http://localhost:3000',
    });

    return launchStageCloudAgent(
      context,
      projectId,
      project,
      'research',
      prompt,
      env,
      dryRun,
    );
  }

  if (
    stage === 'architecture' ||
    stage === 'db_contract' ||
    stage === 'build_plan' ||
    stage === 'design_docs' ||
    stage === 'test_specs' ||
    stage === 'implement'
  ) {
    // If a prior run already finished for this stage but the project never advanced
    // (merge blocked / request timed out / dashboard closed), finalize instead of
    // launching another Cloud Agent (avoids duplicate conflicting PRs).
    {
      const existingRuns = (await db.listAgentRuns(context, projectId)).data || [];
      const finishedForStage = [...existingRuns]
        .filter(
          (r) =>
            r.stage === stage && (r.status === 'finished' || r.status === 'completed'),
        )
        .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))[0];

      if (finishedForStage) {
        for (const run of existingRuns) {
          if (run.stage === stage && run.status === 'running') {
            await db.updateAgentRun(context, run.id, {
              status: 'error',
              error: `Superseded — a finished ${stage} run already exists; finalizing`,
            });
          }
        }

        return finalizeCloudAgentStage(
          context,
          projectId,
          project,
          stage,
          {
            dryRun,
            agentId: finishedForStage.cursorAgentId || 'finished-local',
            runId: finishedForStage.runId || finishedForStage.id,
            status: 'finished',
            prUrl: finishedForStage.prUrl,
          },
          dryRun,
        );
      }
    }

    const reconciled = await reconcileRunningAgentRun(
      context,
      projectId,
      project,
      stage,
      dryRun,
    );
    if (reconciled && reconciled !== 'cleared') return reconciled;

    const promptByStage: Record<string, string> = {
      architecture: buildArchitecturePrompt(project, answers),
      db_contract: buildDbContractPrompt(project),
      build_plan: buildBuildPlanPrompt(project),
      design_docs: buildDesignDocsPrompt(project),
      test_specs: buildTestSpecsPrompt(project),
      implement: buildImplementPrompt(project),
    };
    const prompt = promptByStage[stage];
    const env = buildCloudAgentEnv({
      slug: project.slug,
      schemaName: project.pgSchema,
      accessToken: project.platformAccessToken || `gpt_pending_${project.slug}`,
      baseUrl: process.env.GENTIC_PLATFORM_BASE_URL?.trim() || 'http://localhost:3000',
      includeDatabaseUrls: stage === 'implement',
    });

    if (stage === 'implement' && !dryRun && !env.DATABASE_URL) {
      throw new Error(
        'Build app requires DATABASE_URL in Studio (.env / .env.local) so the Cloud Agent can run Prisma migrations. Set DATABASE_URL (and optional DIRECT_URL) then retry.',
      );
    }

    return launchStageCloudAgent(context, projectId, project, stage, prompt, env, dryRun);
  }

  if (stage === 'publish') {
    // Resume polling if publish already kicked off
    if (
      project.status === 'publishing' &&
      project.vercelDeploymentId &&
      !dryRun
    ) {
      const synced = await syncPublishDeployment(context, projectId, project);
      return synced;
    }

    let accessToken = project.platformAccessToken;
    if (!dryRun) {
      // Always mint a fresh signed gpt_v1 token at publish so Vercel env survives Askable redeploys.
      const provisioned = await provisionPlatformTenant({
        slug: project.slug,
        schemaName: project.pgSchema,
        ownerUserId: context.userId,
        dryRun: false,
      });
      accessToken = provisioned.accessToken;
      await db.updateProject(context, projectId, {
        platformAccessToken: provisioned.accessToken,
        platformTenantId: provisioned.tenantId,
      });
      project = {
        ...project,
        platformAccessToken: provisioned.accessToken,
        platformTenantId: provisioned.tenantId,
      };
    }

    const published = await triggerVercelPublish({
      slug: project.slug,
      schemaName: project.pgSchema,
      accessToken,
      githubRepo: project.githubRepo,
      githubUrl: project.githubUrl,
      dryRun,
    });

    if (dryRun || !published.deploymentId) {
      await db.updateProject(context, projectId, {
        stage: 'publish',
        status: 'completed',
        vercelProjectId: published.projectId,
        vercelDeploymentId: published.deploymentId,
        vercelDeploymentUrl: published.deploymentUrl,
        vercelAppUrl: published.appUrl,
        vercelDeploymentStatus: published.deploymentId ? 'BUILDING' : 'READY',
      });
      return {
        project: {
          ...project,
          stage: 'publish',
          status: 'completed',
          vercelAppUrl: published.appUrl,
        },
        message: published.message,
      };
    }

    await db.updateProject(context, projectId, {
      stage: 'publish',
      status: 'publishing',
      vercelProjectId: published.projectId,
      vercelDeploymentId: published.deploymentId,
      vercelDeploymentUrl: published.deploymentUrl,
      vercelAppUrl: published.appUrl,
      vercelDeploymentStatus: 'BUILDING',
    });
    return {
      project: {
        ...project,
        stage: 'publish',
        status: 'publishing',
        vercelDeploymentId: published.deploymentId,
        vercelAppUrl: published.appUrl,
        vercelDeploymentStatus: 'BUILDING',
      },
      message: `${published.message} Tracking deployment progress…`,
    };
  }

  const nxt = nextStage(stage);
  if (!nxt) {
    await db.updateProject(context, projectId, { status: 'completed' });
    return { project, message: 'Pipeline already complete' };
  }
  await db.updateProject(context, projectId, { stage: nxt, status: 'running' });
  return { project: { ...project, stage: nxt }, message: `Advanced to ${nxt}` };
}

export { parseBuildPlanJson };

/**
 * Poll Cursor for any in-flight agent run on this project and finalize the stage
 * when the agent completes (survives Cloud Run request timeouts).
 */
export async function syncRunningAgentRuns(
  context: SecurityContext,
  projectId: string,
): Promise<AdvanceResult> {
  const db = getDatabaseService();
  const dryRun = isDryRun();
  const projectRes = await db.getProject(context, projectId);
  if (!projectRes.success || !projectRes.data) {
    throw new Error(projectRes.error || 'Project not found');
  }
  const project = projectRes.data;
  const stage = project.stage;

  if (
    stage !== 'research' &&
    stage !== 'architecture' &&
    stage !== 'db_contract' &&
    stage !== 'build_plan' &&
    stage !== 'design_docs' &&
    stage !== 'test_specs' &&
    stage !== 'implement'
  ) {
    return { project, message: 'No cloud-agent stage to sync' };
  }

  const reconciled = await reconcileRunningAgentRun(
    context,
    projectId,
    project,
    stage,
    dryRun,
  );
  if (reconciled === 'cleared') {
    const refreshed = await db.getProject(context, projectId);
    return {
      project: refreshed.data || project,
      message: 'Cleared orphaned agent run with no Cursor id — re-launch the stage',
    };
  }
  if (reconciled) return reconciled;

  return { project, message: 'No running cloud agent for this stage' };
}

function projectContext(project: StudioProjectRecord): SecurityContext {
  return { tenantId: project.tenantId, userId: project.userId };
}

/**
 * Resume or kick off Vercel publish for a project stuck in `publishing`.
 * Retries deploy trigger when no deployment id was persisted (e.g. cron timeout).
 */
export async function syncProjectPublish(
  project: StudioProjectRecord,
): Promise<{ project: StudioProjectRecord; message: string }> {
  const context = projectContext(project);
  const db = getDatabaseService();
  const dryRun = isDryRun();

  if (project.stage === 'publish' && project.status === 'publishing' && !project.vercelDeploymentId && !dryRun) {
    const published = await triggerVercelPublish({
      slug: project.slug,
      schemaName: project.pgSchema,
      accessToken: project.platformAccessToken,
      githubRepo: project.githubRepo,
      githubUrl: project.githubUrl,
      dryRun,
    });
    if (published.deploymentId) {
      const updated = await db.updateProject(context, project.id, {
        vercelProjectId: published.projectId ?? project.vercelProjectId,
        vercelDeploymentId: published.deploymentId,
        vercelDeploymentUrl: published.deploymentUrl ?? project.vercelDeploymentUrl,
        vercelAppUrl: published.appUrl ?? project.vercelAppUrl,
        vercelDeploymentStatus: 'BUILDING',
      });
      project = updated.data || {
        ...project,
        vercelDeploymentId: published.deploymentId,
        vercelDeploymentUrl: published.deploymentUrl ?? project.vercelDeploymentUrl,
        vercelAppUrl: published.appUrl ?? project.vercelAppUrl,
        vercelDeploymentStatus: 'BUILDING',
      };
    } else {
      return {
        project,
        message: published.message || 'Publish still waiting for a Vercel deployment id',
      };
    }
  }

  return syncPublishDeployment(context, project.id, project);
}

/** Poll all in-flight Vercel publishes (cron / background worker). */
export async function syncInFlightPublishDeployments(): Promise<
  Array<{ project: StudioProjectRecord; message: string }>
> {
  const db = getDatabaseService();
  const projects = (await db.listProjectsPublishing()).data || [];
  const results: Array<{ project: StudioProjectRecord; message: string }> = [];
  for (const project of projects) {
    results.push(await syncProjectPublish(project));
  }
  return results;
}

/** Poll Vercel and persist READY / ERROR onto the project. */
export async function syncPublishDeployment(
  context: SecurityContext,
  projectId: string,
  project?: StudioProjectRecord,
): Promise<{ project: StudioProjectRecord; message: string }> {
  const db = getDatabaseService();
  let current = project;
  if (!current) {
    const res = await db.getProject(context, projectId);
    if (!res.success || !res.data) throw new Error(res.error || 'Project not found');
    current = res.data;
  }

  if (!current.vercelDeploymentId) {
    return {
      project: current,
      message: 'No Vercel deployment id to poll',
    };
  }

  const status = await fetchVercelDeploymentStatus({
    deploymentId: current.vercelDeploymentId,
    fallbackAppUrl: current.vercelAppUrl,
  });

  if (status.failed) {
    const updated = await db.updateProject(context, projectId, {
      status: 'failed',
      vercelDeploymentStatus: status.readyState,
      vercelDeploymentUrl: status.deploymentUrl ?? current.vercelDeploymentUrl,
      vercelAppUrl: status.appUrl ?? current.vercelAppUrl,
    });
    return {
      project: updated.data || { ...current, status: 'failed' },
      message: status.message,
    };
  }

  if (status.done && status.readyState === 'READY') {
    const updated = await db.updateProject(context, projectId, {
      status: 'completed',
      vercelDeploymentStatus: 'READY',
      vercelDeploymentUrl: status.deploymentUrl ?? current.vercelDeploymentUrl,
      vercelAppUrl: status.appUrl ?? current.vercelAppUrl,
    });
    return {
      project: updated.data || { ...current, status: 'completed' },
      message: `Published — ${status.appUrl || current.vercelAppUrl || 'app ready'}`,
    };
  }

  const updated = await db.updateProject(context, projectId, {
    status: 'publishing',
    vercelDeploymentStatus: status.readyState,
    vercelDeploymentUrl: status.deploymentUrl ?? current.vercelDeploymentUrl,
    vercelAppUrl: status.appUrl ?? current.vercelAppUrl,
  });
  return {
    project: updated.data || current,
    message: status.message,
  };
}
