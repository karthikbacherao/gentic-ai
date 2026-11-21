import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDatabaseService, resetDatabaseServiceCache, resetStudioMemoryForTests } from '@/lib/db';
import { advancePipeline } from '@/lib/pipeline/orchestrator';
import { advanceMvpApp, createMvpApp } from '@/lib/mvp-apps/service';
import { resetMvpAppStoreForTests } from '@/lib/mvp-apps/store';
import type { CreateMvpAppInput } from '@/lib/mvp-apps/schemas';
import { mapFounderProgress } from '@/lib/mvp-apps/founder-progress';

vi.mock('@/lib/github/scaffold', () => ({
  scaffoldGithubRepo: vi.fn(),
  scaffoldGithubRepoFromFiles: vi.fn(),
  getGithubOrg: () => 'gentic-ai',
  getTemplateRepo: () => 'gentic-starter',
}));

vi.mock('@/lib/platform/provision', async () => {
  const actual = await vi.importActual<typeof import('@/lib/platform/provision')>(
    '@/lib/platform/provision',
  );
  return {
    ...actual,
    provisionPlatformTenant: vi.fn(async (input: { slug: string; schemaName: string }) => ({
      dryRun: true,
      tenantId: input.slug,
      schemaName: input.schemaName,
      accessToken: `gpt_test_${input.slug}`,
      baseUrl: 'https://askable.test',
    })),
  };
});

import { scaffoldGithubRepo } from '@/lib/github/scaffold';

const scaffoldMock = vi.mocked(scaffoldGithubRepo);

function mvpBrief(partial?: Partial<CreateMvpAppInput>): CreateMvpAppInput {
  return {
    launchOsProjectId: 'gentic-startup-studio:founder-1',
    briefHash: 'briefhashscaffoldfail01',
    title: 'Scaffold Fail App',
    pitch: 'Regression coverage for stuck scaffold status.',
    tier: 'mvp',
    skipQuestionnaire: true,
    tenantId: 'gentic-startup-studio',
    founderUserId: 'founder-1',
    slugHint: 'scaffold-fail-app',
    prdMarkdown: '# Scaffold Fail App\n\n## Problem\nStuck scaffolds.\n\n## Solution\nFail closed.',
    homepage: {
      sections: [
        { id: '1', kind: 'hero', headline: 'Ship', body: 'Fast', ctaLabel: 'Start' },
      ],
    },
    features: [{ featId: 'FEAT-1', name: 'Track', moscow: 'must' }],
    journeys: [{ ujId: 'UJ-1', persona: 'Ops', ahaOutcome: 'First win', featIds: ['FEAT-1'] }],
    measurement: {
      ingestUrl: 'https://launchos.example/api/mvp-launch/events',
      ingestToken: 'it_test_token_12345678',
      events: ['mvp_page_view', 'mvp_signup', 'mvp_login'],
    },
    ...partial,
  };
}

describe('scaffold failure regression', () => {
  beforeEach(() => {
    resetStudioMemoryForTests();
    resetDatabaseServiceCache();
    resetMvpAppStoreForTests();
    process.env.STUDIO_DRY_RUN = 'true';
    process.env.STUDIO_MVP_APP_DRY_RUN = '0';
    process.env.GITHUB_TOKEN = 'test-token';
    scaffoldMock.mockReset();
  });

  it('marks project failed when GitHub scaffold throws (does not leave running)', async () => {
    scaffoldMock.mockRejectedValue(
      new Error(
        'GitHub authentication failed (401). Set a valid GITHUB_TOKEN on Studio (Cloud Run) — expired tokens leave projects stuck in scaffold.',
      ),
    );

    const db = getDatabaseService();
    const context = { tenantId: 'gentic-studio', userId: 'tester' };
    const created = await db.createProject(context, {
      title: 'Stuck Scaffold',
      pitch: 'Should fail closed',
      tier: 'mvp',
      slug: 'stuck-scaffold',
      pgSchema: 'stuck_scaffold',
    });
    expect(created.success).toBe(true);
    const projectId = created.data!.id;

    await expect(advancePipeline(context, projectId)).rejects.toThrow(/GitHub authentication failed/i);

    const after = await db.getProject(context, projectId);
    expect(after.data?.stage).toBe('scaffold');
    expect(after.data?.status).toBe('failed');
    expect(after.data?.githubUrl).toBeFalsy();
  });

  it('retry after failed scaffold advances when GitHub succeeds', async () => {
    scaffoldMock
      .mockRejectedValueOnce(new Error('GitHub template generate failed (500): boom'))
      .mockResolvedValueOnce({
        dryRun: true,
        repo: 'gentic-ai/stuck-scaffold-retry',
        url: 'https://github.com/gentic-ai/stuck-scaffold-retry',
        defaultBranch: 'main',
        commitSha: 'abc123',
      });

    const db = getDatabaseService();
    const context = { tenantId: 'gentic-studio', userId: 'tester' };
    const created = await db.createProject(context, {
      title: 'Retry Scaffold',
      pitch: 'Recover after token fix',
      tier: 'mvp',
      slug: 'stuck-scaffold-retry',
      pgSchema: 'stuck_scaffold_retry',
    });
    const projectId = created.data!.id;

    await expect(advancePipeline(context, projectId)).rejects.toThrow(/template generate failed/i);
    expect((await db.getProject(context, projectId)).data?.status).toBe('failed');

    const recovered = await advancePipeline(context, projectId);
    expect(recovered.project.stage).toBe('research');
    expect(recovered.project.status).toBe('running');
    expect(recovered.project.githubUrl).toContain('stuck-scaffold-retry');
  });

  it('mvp-apps advance failure surfaces founder workspace milestone as error', async () => {
    process.env.STUDIO_MVP_APP_DRY_RUN = '1';
    const created = await createMvpApp(mvpBrief());
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    // Force live advance path with a studio project + failing scaffold.
    process.env.STUDIO_MVP_APP_DRY_RUN = '0';
    resetMvpAppStoreForTests();
    resetStudioMemoryForTests();
    resetDatabaseServiceCache();

    const db = getDatabaseService();
    const context = {
      tenantId: 'gentic-startup-studio',
      userId: 'founder-1',
      role: 'service' as const,
    };
    const project = await db.createProject(context, {
      title: 'LaunchOS MVP',
      pitch: 'From LaunchOS',
      tier: 'mvp',
      slug: 'launchos-mvp-scaffold-fail',
      pgSchema: 'launchos_mvp_scaffold_fail',
    });
    expect(project.success).toBe(true);

    const { saveMvpApp } = await import('@/lib/mvp-apps/store');
    const now = new Date().toISOString();
    saveMvpApp({
      id: project.data!.id,
      studioProjectId: project.data!.id,
      launchOsProjectId: 'gentic-startup-studio:founder-1',
      briefHash: 'briefhashscaffoldfail01',
      slug: project.data!.slug,
      title: project.data!.title,
      pgSchema: project.data!.pgSchema,
      stage: 'intake',
      status: 'draft',
      dryRun: false,
      brief: mvpBrief(),
      createdAt: now,
      startedAt: now,
      updatedAt: now,
    });

    scaffoldMock.mockRejectedValue(
      new Error('GitHub authentication failed (401). Set a valid GITHUB_TOKEN on Studio.'),
    );

    const advanced = await advanceMvpApp(project.data!.id);
    expect(advanced.ok).toBe(false);
    if (advanced.ok) return;
    expect(advanced.error).toMatch(/GitHub authentication failed/i);

    const after = await db.getProject(context, project.data!.id);
    expect(after.data?.status).toBe('failed');

    const milestones = mapFounderProgress({
      stage: 'scaffold',
      status: after.data?.status,
    });
    expect(milestones.find((m) => m.milestoneId === 'workspace')?.status).toBe('error');
  });
});
