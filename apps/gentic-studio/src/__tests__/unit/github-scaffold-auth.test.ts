import { afterEach, describe, expect, it, vi } from 'vitest';

describe('scaffoldGithubRepo auth failures', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
    delete process.env.GITHUB_TOKEN;
    delete process.env.STUDIO_DRY_RUN;
  });

  it('throws an actionable error when GitHub returns 401 Bad credentials', async () => {
    process.env.GITHUB_TOKEN = 'gith_invalid_token';
    process.env.STUDIO_DRY_RUN = 'false';

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: 'Bad credentials' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );

    const { scaffoldGithubRepo } = await import('@/lib/github/scaffold');
    await expect(
      scaffoldGithubRepo(
        {
          slug: 'daily-weekly-activity-tracking',
          title: 'Daily/Weekly Activity Tracking',
          pgSchema: 'daily_weekly_activity_tracking',
          prdMarkdown: '# PRD',
          agentsSpecJson: '{}',
          knowledgeSpecJson: '{}',
          toolsSpecJson: '{}',
          workflowsSpecJson: '{}',
        },
        { dryRun: false },
      ),
    ).rejects.toThrow(/GitHub authentication failed \(401\).*GITHUB_TOKEN/i);
  });
});
