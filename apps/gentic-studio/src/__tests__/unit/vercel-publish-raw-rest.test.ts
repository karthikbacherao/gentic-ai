import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('triggerVercelPublish raw REST (SDK validation bypass)', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.resetModules();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    process.env.VERCEL_TOKEN = 'vercel_test_token';
    process.env.VERCEL_TEAM_ID = 'team_test';
    process.env.GENTIC_PLATFORM_BASE_URL = 'https://askable.test';
    process.env.STUDIO_DRY_RUN = 'false';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.VERCEL_TOKEN;
    delete process.env.VERCEL_TEAM_ID;
    delete process.env.GENTIC_PLATFORM_BASE_URL;
    delete process.env.STUDIO_DRY_RUN;
  });

  it('creates a project via REST even when response has extra fields SDK would reject', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method || 'GET').toUpperCase();

      if (method === 'GET' && url.includes('/v9/projects/')) {
        return new Response(JSON.stringify({ error: { code: 'not_found', message: 'Not found' } }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (method === 'POST' && url.includes('/v11/projects')) {
        // Shape that historically triggered @vercel/sdk "Response validation failed"
        // after a successful create (extra / renamed fields from Vercel API).
        return new Response(
          JSON.stringify({
            id: 'prj_daily_weekly_activity_tracking',
            name: 'daily-weekly-activity-tracking',
            accountId: 'acct_x',
            updatedAt: Date.now(),
            createdAt: Date.now(),
            framework: 'nextjs',
            link: {
              type: 'github',
              repo: 'daily-weekly-activity-tracking',
              org: 'gentic-ai',
              repoId: 123,
              gitCredentialId: 'cred_x',
              productionBranch: 'main',
              // Extra fields SDK schemas have rejected in the wild:
              sourceless: false,
              createdAt: Date.now(),
              updatedAt: Date.now(),
              deployHooks: [],
            },
            latestDeployment: { id: 'dpl_x', url: 'daily-weekly-activity-tracking.vercel.app' },
            targets: { production: { id: 'dpl_x' } },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      if (method === 'POST' && url.includes('/env')) {
        return new Response(JSON.stringify({ created: [], failed: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (method === 'POST' && url.includes('/v13/deployments')) {
        return new Response(
          JSON.stringify({ id: 'dpl_new', url: 'daily-weekly-activity-tracking-abc.vercel.app' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      return new Response(JSON.stringify({ error: { message: `unexpected ${method} ${url}` } }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const { triggerVercelPublish } = await import('@/lib/platform/publish');
    const result = await triggerVercelPublish({
      slug: 'daily-weekly-activity-tracking',
      schemaName: 'daily_weekly_activity_tracking',
      accessToken: 'gpt_test',
      githubRepo: 'gentic-ai/daily-weekly-activity-tracking',
      githubUrl: 'https://github.com/gentic-ai/daily-weekly-activity-tracking',
      dryRun: false,
    });

    expect(result.projectCreated).toBe(true);
    expect(result.projectId).toBe('prj_daily_weekly_activity_tracking');
    expect(result.gitLinked).toBe(true);
    expect(result.deploymentId).toBe('dpl_new');
    expect(result.message).not.toMatch(/Response validation failed/i);

    const createCall = fetchMock.mock.calls.find(([url, init]) => {
      return String(url).includes('/v11/projects') && (init as RequestInit | undefined)?.method === 'POST';
    });
    expect(createCall).toBeTruthy();
    const createBody = JSON.parse(String((createCall![1] as RequestInit).body));
    expect(createBody).toMatchObject({
      name: 'daily-weekly-activity-tracking',
      framework: 'nextjs',
      gitRepository: { type: 'github', repo: 'gentic-ai/daily-weekly-activity-tracking' },
    });
  });

  it('surfaces real Vercel API errors instead of SDK validation noise', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method || 'GET').toUpperCase();
      if (method === 'GET' && url.includes('/v9/projects/')) {
        return new Response(JSON.stringify({ error: { message: 'Not found' } }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (method === 'POST' && url.includes('/v11/projects')) {
        return new Response(
          JSON.stringify({ error: { code: 'forbidden', message: 'Not authorized' } }),
          { status: 403, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response('{}', { status: 500 });
    });

    const { triggerVercelPublish } = await import('@/lib/platform/publish');
    await expect(
      triggerVercelPublish({
        slug: 'daily-weekly-activity-tracking',
        schemaName: 'daily_weekly_activity_tracking',
        accessToken: 'gpt_test',
        githubRepo: 'gentic-ai/daily-weekly-activity-tracking',
        githubUrl: 'https://github.com/gentic-ai/daily-weekly-activity-tracking',
        dryRun: false,
      }),
    ).rejects.toThrow(/Vercel createProject failed \(403\).*Not authorized/i);
  });
});
