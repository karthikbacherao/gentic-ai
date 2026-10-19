import { beforeEach, describe, expect, it } from 'vitest';
import { slugToPgSchema, slugifyTitle } from '@/lib/constants';
import { getDatabaseService, resetDatabaseServiceCache, resetStudioMemoryForTests } from '@/lib/db';
import { hashPrompt } from '@/lib/cursor/client';
import {
  buildIntakeQuestionsPrompt,
  generateQuestionsLocally,
} from '@/lib/intake/generate-questions';
import { buildCloudAgentEnv } from '@/lib/platform/provision';
import { advancePipeline } from '@/lib/pipeline/orchestrator';

describe('gentic-studio core', () => {
  beforeEach(() => {
    resetStudioMemoryForTests();
    resetDatabaseServiceCache();
    process.env.STUDIO_DRY_RUN = 'true';
  });

  it('generates idea-specific intake questions by tier', () => {
    const mvp = generateQuestionsLocally({
      title: 'Fleet Assist',
      pitch: 'Dispatch agents that ground answers in fleet manuals and open work orders',
      tier: 'mvp',
    });
    const enterprise = generateQuestionsLocally({
      title: 'Fleet Assist',
      pitch: 'Dispatch agents that ground answers in fleet manuals and open work orders',
      tier: 'enterprise',
    });

    expect(mvp.some((q) => q.prompt.includes('Fleet Assist'))).toBe(true);
    expect(mvp.some((q) => /knowledge|agent|tool|workflow/i.test(q.id + q.prompt))).toBe(true);
    expect(mvp.every((q) => q.choices.length === 3)).toBe(true);
    expect(mvp.some((q) => q.selection === 'multiple')).toBe(true);
    expect(mvp.some((q) => q.selection === 'single')).toBe(true);
    expect(enterprise.length).toBeGreaterThan(mvp.length);
    expect(enterprise.some((q) => q.id === 'compliance' || q.id === 'authz')).toBe(true);

    const prompt = buildIntakeQuestionsPrompt({
      title: 'Fleet Assist',
      pitch: 'Dispatch agents…',
      tier: 'startup',
    });
    expect(prompt).toMatch(/thorough questionnaire/i);
    expect(prompt).toMatch(/agent-native/i);
    expect(prompt).toMatch(/selection": "multiple"/);
    expect(prompt).toMatch(/Fleet Assist/);
  });

  it('slugifies titles into pg schemas', () => {
    expect(slugifyTitle('Acme Ops Hub!')).toBe('acme-ops-hub');
    expect(slugToPgSchema('acme-ops-hub')).toBe('acme_ops_hub');
  });

  it('creates projects and advances dry-run pipeline through scaffold', async () => {
    const db = getDatabaseService();
    const context = { tenantId: 'gentic-studio', userId: 'tester' };
    const created = await db.createProject(context, {
      title: 'Acme Agent Desk',
      pitch: 'Support agent with knowledge and workflows',
      tier: 'mvp',
      slug: 'acme-agent-desk',
      pgSchema: 'acme_agent_desk',
    });
    expect(created.success).toBe(true);
    await db.saveAnswers(context, created.data!.id, [
      { questionId: 'primary-agent', choiceId: 'resolve' },
      { questionId: 'knowledge-sources', choiceId: 'docs' },
      { questionId: 'core-tools', choiceId: 'domain-crud' },
      { questionId: 'workflow-shape', choiceId: 'hitl' },
    ]);

    const result = await advancePipeline(context, created.data!.id);
    expect(result.project.githubRepo).toContain('acme-agent-desk');
    // First advance: intake → scaffold (creates repo), then lands on research
    expect(result.project.stage).toBe('research');

    const artifacts = await db.listArtifacts(context, created.data!.id);
    const kinds = (artifacts.data || []).map((a) => a.kind);
    expect(kinds).toContain('prd');
    expect(kinds).toContain('agents_spec');
    expect(kinds).toContain('knowledge_spec');
    expect(kinds).toContain('tools_spec');
    expect(kinds).toContain('workflows_spec');
  });

  it('adds pgbouncer params for Prisma pooler URLs', async () => {
    const { resolvePrismaDatabaseUrl } = await import('@/lib/db/config');
    expect(resolvePrismaDatabaseUrl('postgresql://u:p@host:6543/db')).toBe(
      'postgresql://u:p@host:6543/db?pgbouncer=true&connection_limit=1',
    );
    expect(
      resolvePrismaDatabaseUrl('postgresql://u:p@host/db?pgbouncer=true&connection_limit=5'),
    ).toBe('postgresql://u:p@host/db?pgbouncer=true&connection_limit=5');
  });

  it('builds platform env for cloud agents', () => {
    const env = buildCloudAgentEnv({
      slug: 'acme',
      schemaName: 'acme',
      accessToken: 'gpt_test',
      baseUrl: 'https://askable.test',
    });
    expect(env.STARTER_DB_MODE).toBe('platform');
    expect(env.GENTIC_PLATFORM_ACCESS_TOKEN).toBe('gpt_test');
    expect(env.STARTER_PG_SCHEMA).toBe('acme');
    expect(env.DATABASE_URL).toBeUndefined();
    expect(hashPrompt('x')).toHaveLength(16);
  });

  it('forwards Studio DATABASE_URL and DIRECT_URL for Build app agents', () => {
    const prevDb = process.env.DATABASE_URL;
    const prevDirect = process.env.DIRECT_URL;
    process.env.DATABASE_URL = 'postgresql://pooler/db';
    delete process.env.DIRECT_URL;
    try {
      const env = buildCloudAgentEnv({
        slug: 'acme',
        schemaName: 'acme',
        accessToken: 'gpt_test',
        baseUrl: 'https://askable.test',
        includeDatabaseUrls: true,
      });
      expect(env.DATABASE_URL).toBe('postgresql://pooler/db');
      expect(env.DIRECT_URL).toBe('postgresql://pooler/db');
    } finally {
      if (prevDb === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = prevDb;
      if (prevDirect === undefined) delete process.env.DIRECT_URL;
      else process.env.DIRECT_URL = prevDirect;
    }
  });

  it('builds only required Vercel env keys for publish', async () => {
    const { buildRequiredVercelEnvVars, REQUIRED_VERCEL_ENV_KEYS } = await import(
      '@/lib/platform/publish'
    );
    const vars = buildRequiredVercelEnvVars({
      slug: 'acme-app',
      schemaName: 'acme_app',
      accessToken: 'gpt_secret',
      platformBaseUrl: 'https://askable.test',
    });
    expect(vars.map((v) => v.key)).toEqual([...REQUIRED_VERCEL_ENV_KEYS]);
    expect(vars.find((v) => v.key === 'GENTIC_PLATFORM_ACCESS_TOKEN')?.type).toBe('encrypted');
    expect(vars.find((v) => v.key === 'STARTER_DB_MODE')?.value).toBe('platform');
  });

  it('defaults PR merge mode to always and parses modes', async () => {
    const { getPrMergeMode, extractPrUrlFromText, parsePrNumber } = await import(
      '@/lib/github/pr-merge'
    );
    const prev = process.env.STUDIO_PR_MERGE_MODE;
    try {
      delete process.env.STUDIO_PR_MERGE_MODE;
      expect(getPrMergeMode()).toBe('always');
      process.env.STUDIO_PR_MERGE_MODE = 'ci_success';
      expect(getPrMergeMode()).toBe('ci_success');
      process.env.STUDIO_PR_MERGE_MODE = 'off';
      expect(getPrMergeMode()).toBe('off');
    } finally {
      if (prev === undefined) delete process.env.STUDIO_PR_MERGE_MODE;
      else process.env.STUDIO_PR_MERGE_MODE = prev;
    }
    expect(extractPrUrlFromText('see https://github.com/gentic-ai/acme/pull/12 done')).toBe(
      'https://github.com/gentic-ai/acme/pull/12',
    );
    expect(parsePrNumber('https://github.com/gentic-ai/acme/pull/12')).toBe(12);
  });

  it('recognizes persisted Cursor agent ids vs launch placeholders', async () => {
    const { isPersistedCursorAgentId, resolveAgentWaitTimeoutMs, extractPrUrl } = await import(
      '@/lib/cursor/client'
    );
    expect(isPersistedCursorAgentId('bc-5cd04459-4474-4750-a0b1-63d47ca6fd76')).toBe(true);
    expect(isPersistedCursorAgentId(null)).toBe(false);
    expect(isPersistedCursorAgentId('bc-error')).toBe(false);
    expect(isPersistedCursorAgentId('bc-missing-key')).toBe(false);
    expect(isPersistedCursorAgentId('bc-dryrun-abc')).toBe(false);
    expect(isPersistedCursorAgentId('bc-nosdk-abc')).toBe(false);
    expect(extractPrUrl('opened https://github.com/gentic-ai/x/pull/3')).toBe(
      'https://github.com/gentic-ai/x/pull/3',
    );

    const prev = process.env.STUDIO_AGENT_WAIT_MS;
    try {
      delete process.env.STUDIO_AGENT_WAIT_MS;
      expect(resolveAgentWaitTimeoutMs()).toBe(8 * 60 * 1000);
      expect(resolveAgentWaitTimeoutMs(12_000)).toBe(12_000);
      process.env.STUDIO_AGENT_WAIT_MS = '90000';
      expect(resolveAgentWaitTimeoutMs()).toBe(90_000);
    } finally {
      if (prev === undefined) delete process.env.STUDIO_AGENT_WAIT_MS;
      else process.env.STUDIO_AGENT_WAIT_MS = prev;
    }
  });

  it('schedules RSI for next 08:00 and selects 3–5 features', async () => {
    const { computeNextRsiRunAt, selectFeaturesForRelease } = await import('@/lib/rsi/schedule');
    const beforeEight = new Date('2026-08-26T06:00:00.000Z');
    const next = computeNextRsiRunAt(beforeEight, 'UTC', 8);
    expect(next.toISOString()).toBe('2026-08-26T08:00:00.000Z');
    const afterEight = new Date('2026-08-26T09:00:00.000Z');
    expect(computeNextRsiRunAt(afterEight, 'UTC', 8).toISOString()).toBe('2026-08-27T08:00:00.000Z');

    const picked = selectFeaturesForRelease(
      [
        { priority: 10, sortOrder: 0 },
        { priority: 9, sortOrder: 1 },
        { priority: 8, sortOrder: 2 },
        { priority: 7, sortOrder: 3 },
        { priority: 6, sortOrder: 4 },
        { priority: 5, sortOrder: 5 },
      ],
      3,
      5,
    );
    expect(picked).toHaveLength(5);
    expect(picked[0].priority).toBe(10);
  });

  it('creates projects with Recursive Self Improvement enabled', async () => {
    const db = getDatabaseService();
    const context = { tenantId: 'gentic-studio', userId: 'tester' };
    const created = await db.createProject(context, {
      title: 'RSI Demo',
      pitch: 'Daily self-improving agent product',
      tier: 'mvp',
      slug: 'rsi-demo',
      pgSchema: 'rsi_demo',
      recursiveSelfImprovement: true,
      rsiTimezone: 'UTC',
    });
    expect(created.success).toBe(true);
    expect(created.data?.recursiveSelfImprovement).toBe(true);
    await db.replaceFeatures(context, created.data!.id, [
      { featureKey: 'a', title: 'A', priority: 3 },
      { featureKey: 'b', title: 'B', priority: 2 },
      { featureKey: 'c', title: 'C', priority: 1 },
    ]);
    const features = await db.listFeatures(context, created.data!.id);
    expect(features.data).toHaveLength(3);
  });

  it('dry-run skips PR merge', async () => {
    const { maybeMergeAgentPullRequest } = await import('@/lib/github/pr-merge');
    const result = await maybeMergeAgentPullRequest({
      repoUrl: 'https://github.com/gentic-ai/acme',
      githubRepo: 'gentic-ai/acme',
      prUrl: 'https://github.com/gentic-ai/acme/pull/1',
      dryRun: true,
    });
    expect(result.skipped).toBe(true);
    expect(result.merged).toBe(false);
    expect(result.mode).toBe('always');
  });

  it('normalizes GitHub repos to owner/name for Vercel', async () => {
    const { parseGithubRepo } = await import('@/lib/platform/publish');
    expect(
      parseGithubRepo({
        githubRepo: 'gentic-ai/startup-finance-dashboard',
        githubUrl: null,
      }),
    ).toBe('gentic-ai/startup-finance-dashboard');
    expect(
      parseGithubRepo({
        githubRepo: 'startup-finance-dashboard',
        githubUrl: null,
        slug: 'startup-finance-dashboard',
      }),
    ).toBe('gentic-ai/startup-finance-dashboard');
    expect(
      parseGithubRepo({
        githubRepo: null,
        githubUrl: 'https://github.com/gentic-ai/startup-finance-dashboard',
      }),
    ).toBe('gentic-ai/startup-finance-dashboard');
  });
});
