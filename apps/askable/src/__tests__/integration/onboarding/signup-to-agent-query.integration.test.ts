/**
 * E2E onboarding integration: signup → add website → sales agent → knowledge Q&A.
 *
 * Flow:
 * 1. Sign up a new user (Supabase mocked; Prisma user + tenant role created)
 * 2. Add https://www.gentic.in to the workspace
 * 3. Skip crawl / extra knowledge sources (website binding + collection seeded minimally)
 * 4. Create a sales website agent linked to website knowledge collection
 * 5. Ask what Gentic is and verify knowledge-backed context is returned
 *
 * Knowledge-source HTTP is mocked (KaaS). Uses real Prisma test DB.
 */

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as loginPOST } from '@/app/api/auth/login/route';
import { POST as tenantsPOST } from '@/app/api/askable/admin/tenants/route';
import { POST as createAgentPOST } from '@/app/api/create-agent/route';
import { GET as listAgentsGET } from '@/app/api/askable/admin/agents/route';
import { GET as getAgentGET } from '@/app/api/agents/[agentId]/route';
import { fetchInitialPromptContext } from '@/lib/user-section/kg-query-client';
import { getTestPrisma } from '@/test-utils/setup-integration-tests';

const GENTIC_KNOWLEDGE_SNIPPET =
  'Gentic builds Askable, an AI voice agent platform for website conversion and customer conversations.';

const authState = vi.hoisted(() => ({
  email: '',
  userId: '',
  tenantId: '',
  name: 'E2E Signup User',
}));

const mockSignUp = vi.hoisted(() => vi.fn());

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    auth: {
      signUp: mockSignUp,
      signInWithPassword: vi.fn(),
      getUser: vi.fn(),
    },
  })),
}));

vi.mock('@/lib/integrations/admin-session', () => ({
  resolveAdminSession: vi.fn(async () => {
    if (!authState.userId) return null;
    return {
      userId: authState.userId,
      email: authState.email,
      tenantId: authState.tenantId,
      role: 'admin',
    };
  }),
  resolveAdminSessionDetailed: vi.fn(async () => {
    if (!authState.userId) {
      return { ok: false as const, reason: 'missing_bearer' as const };
    }
    return {
      ok: true as const,
      session: {
        userId: authState.userId,
        email: authState.email,
        tenantId: authState.tenantId,
        role: 'admin',
      },
    };
  }),
}));

vi.mock('@/lib/admin/knowledge-wm-registration', () => ({
  scheduleKnowledgeWmDefinitionsEnsure: vi.fn(() => ({
    attempted: false,
    configured: true,
    registered: [],
    deferred: true,
  })),
  ensureKnowledgeWmDefinitionsForTenant: vi.fn(async () => ({
    attempted: false,
    configured: true,
    registered: [],
    deferred: true,
  })),
}));

vi.mock('@repo/prisma-extension-redis', () => ({
  invalidateModelCache: vi.fn(() => Promise.resolve()),
}));

function jsonRequest(url: string, body: unknown, method = 'POST'): NextRequest {
  return new NextRequest(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function installKnowledgeSourceMocks(): void {
  const originalFetch = global.fetch;
  global.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (!url.includes('/api/kaas/query')) {
      return originalFetch(input, init);
    }

    const body =
      typeof init?.body === 'string' ? JSON.parse(init.body) : {};

    if (body.queryMode === 'initial_prompt_context') {
      return new Response(
        JSON.stringify({
          success: true,
          queryMode: 'initial_prompt_context',
          regions: [
            {
              regionId: 'about-gentic',
              title: 'About Gentic',
              content: GENTIC_KNOWLEDGE_SNIPPET,
              nodeId: 'kg-node-gentic',
              updatedAt: new Date().toISOString(),
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }

    if (body.queryMode === 'hybrid' || body.query) {
      return new Response(
        JSON.stringify({
          success: true,
          results: [
            {
              sourceChunkId: 'chunk-gentic-1',
              sourceDocumentId: 'doc-gentic-1',
              fileName: 'what-is-gentic.md',
              documentClass: 'web_page',
              chunkIndex: 0,
              score: 0.94,
              content: GENTIC_KNOWLEDGE_SNIPPET,
            },
          ],
          latencyMs: 12,
          traceId: 'trace-e2e',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }

    return new Response(JSON.stringify({ success: false, error: 'unexpected kaas body' }), {
      status: 400,
    });
  }) as typeof fetch;
}

async function seedWebsiteKnowledgeSources(
  prisma: ReturnType<typeof getTestPrisma>,
  input: { tenantId: string; userId: string; siteRootUrl: string },
) {
  const domain = new URL(input.siteRootUrl).hostname;
  const collection = await prisma.askbKnowledgeCollection.upsert({
    where: {
      tenantId_key: {
        tenantId: input.tenantId,
        key: 'website',
      },
    },
    update: {
      userId: input.userId,
      name: 'Website Sources',
      status: 'active',
      isDefault: true,
    },
    create: {
      tenantId: input.tenantId,
      userId: input.userId,
      key: 'website',
      name: 'Website Sources',
      isDefault: true,
      status: 'active',
      crawlMode: 'BASIC',
    },
  });

  const existingBinding = await prisma.askbSourceBinding.findFirst({
    where: {
      tenantId: input.tenantId,
      knowledgeCollectionId: collection.id,
      canonicalUrl: input.siteRootUrl,
    },
  });

  const binding =
    existingBinding ??
    (await prisma.askbSourceBinding.create({
      data: {
        tenantId: input.tenantId,
        userId: input.userId,
        sourceType: 'WEBSITE_URL',
        recordId: domain,
        sourceId: domain,
        canonicalUrl: input.siteRootUrl,
        knowledgeCollectionId: collection.id,
        status: 'active',
        crawlMode: 'BASIC',
      },
    }));

  return { collection, binding };
}

async function askHybridKnowledgeQuestion(input: {
  tenantId: string;
  userId: string;
  knowledgeCollectionId: string;
  query: string;
}): Promise<string> {
  const baseUrl = process.env.KNOWLEDGE_SOURCE_BASE_URL?.trim() || 'http://localhost:3050';
  const response = await fetch(`${baseUrl}/api/kaas/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      queryMode: 'hybrid',
      query: input.query,
      tenantId: input.tenantId,
      userId: input.userId,
      knowledgeCollectionId: input.knowledgeCollectionId,
      topK: 5,
    }),
  });
  const data = (await response.json()) as {
    results?: Array<{ content?: string }>;
  };
  return (data.results ?? []).map((row) => row.content ?? '').join('\n');
}

describe('Onboarding E2E: signup → website → sales agent → Gentic Q&A', () => {
  const testPrisma = getTestPrisma();
  const runId = Date.now();
  const testEmail = `gentic-test-${runId}@gentic.in`;
  const testPassword = 'E2e-Test-Password-123!';
  const agentId = `test-e2e-sales-${runId}`;
  const siteRootUrl = 'https://www.gentic.in';

  let knowledgeCollectionId = '';
  const originalFetch = global.fetch;

  beforeAll(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key';
    process.env.KNOWLEDGE_SOURCE_BASE_URL = 'http://localhost:3050';

    mockSignUp.mockImplementation(async ({ email }: { email: string }) => ({
      data: {
        user: {
          id: `supabase-e2e-${runId}`,
          email,
          user_metadata: { name: authState.name },
        },
        session: {
          access_token: `mock-token-${runId}`,
          refresh_token: 'mock-refresh',
          expires_at: Date.now() + 3_600_000,
        },
      },
      error: null,
    }));

    installKnowledgeSourceMocks();
  });

  afterAll(async () => {
    global.fetch = originalFetch;

    if (authState.tenantId) {
      await testPrisma.askbAgent.deleteMany({ where: { tenantId: authState.tenantId } });
      await testPrisma.askbSourceBinding.deleteMany({ where: { tenantId: authState.tenantId } });
      await testPrisma.askbKnowledgeCollection.deleteMany({ where: { tenantId: authState.tenantId } });
      await testPrisma.askbTenant.deleteMany({ where: { tenantId: authState.tenantId } });
    }

    await testPrisma.askbUserRole.deleteMany({ where: { email: testEmail } });
    await testPrisma.user.deleteMany({ where: { email: testEmail } });
  });

  it('runs signup, add website, create sales agent, and answers a Gentic knowledge question', async () => {
    // Step 1 — sign up
    const signupRes = await loginPOST(
      jsonRequest('http://localhost/api/auth/login', {
        email: testEmail,
        password: testPassword,
        name: authState.name,
      }),
    );
    expect(signupRes.status).toBe(200);
    const signupData = await signupRes.json();
    expect(signupData.success).toBe(true);
    expect(signupData.user.email).toBe(testEmail);
    expect(signupData.user.tenantId).toMatch(/^askable-/);

    authState.email = signupData.user.email;
    authState.userId = signupData.user.id;
    authState.tenantId = signupData.user.tenantId;

    const role = await testPrisma.askbUserRole.findUnique({
      where: {
        email_tenantId: { email: testEmail, tenantId: authState.tenantId },
      },
    });
    expect(role?.isActive).toBe(true);

    // Step 2 — add https://www.gentic.in
    const addWebsiteRes = await tenantsPOST(
      jsonRequest('http://localhost/api/askable/admin/tenants', {
        action: 'add-website',
        siteRootUrl,
      }),
    );
    expect(addWebsiteRes.status).toBe(200);
    const addWebsiteData = await addWebsiteRes.json();
    expect(addWebsiteData.success).toBe(true);
    expect(addWebsiteData.tenantId).toBe(authState.tenantId);
    expect(addWebsiteData.domain).toBe('www.gentic.in');

    const tenantRow = await testPrisma.askbTenant.findUnique({
      where: { tenantId: authState.tenantId },
    });
    expect(tenantRow?.domain).toBe('www.gentic.in');
    expect(tenantRow?.siteRootUrl).toBe(siteRootUrl);

    // Step 3 — skip crawl; seed minimal website knowledge wiring only
    const { collection, binding } = await seedWebsiteKnowledgeSources(testPrisma, {
      tenantId: authState.tenantId,
      userId: authState.userId,
      siteRootUrl,
    });
    knowledgeCollectionId = collection.id;
    expect(binding.canonicalUrl).toBe(siteRootUrl);

    // Step 4 — create sales website agent (dashboard wizard shape)
    const createAgentRes = await createAgentPOST(
      jsonRequest('http://localhost/api/create-agent', {
        id: agentId,
        name: 'Gentic Sales Agent',
        tenantId: authState.tenantId,
        userId: authState.userId,
        type: 'qna',
        status: 'active',
        configuration: {
          role: 'sales',
          industry: 'bfsi',
          category: 'financial_services',
          agentType: 'website',
          channelType: 'website',
          valueSettings: ['product_discovery'],
          complianceEnabled: false,
          languageCode: 'en',
          knowledgeCollectionId: collection.id,
          knowledgeGraphTenantId: authState.tenantId,
          knowledgeGraphUserId: authState.userId,
          allowedDomains: ['www.gentic.in', 'gentic.in'],
        },
        knowledgeSourceIds: [binding.id],
      }),
    );
    expect(createAgentRes.status).toBe(201);
    const createAgentData = await createAgentRes.json();
    expect(createAgentData.success).toBe(true);
    expect(createAgentData.data.type).toBe('qna');
    expect(createAgentData.data.configuration.role).toBe('sales');

    const listAgentsRes = await listAgentsGET(
      new NextRequest(
        `http://localhost/api/askable/admin/agents?tenantId=${encodeURIComponent(authState.tenantId)}`,
        { headers: { Authorization: `Bearer mock-token-${runId}` } },
      ),
    );
    expect(listAgentsRes.status).toBe(200);
    const listAgentsData = await listAgentsRes.json();
    expect(listAgentsData.success).toBe(true);
    expect((listAgentsData.agents as Array<{ id: string }>).some((a) => a.id === agentId)).toBe(true);

    const getAgentRes = await getAgentGET(
      new NextRequest(`http://localhost/api/agents/${agentId}`),
      { params: Promise.resolve({ agentId }) },
    );
    expect(getAgentRes.status).toBe(200);
    const agentData = await getAgentRes.json();
    expect(agentData.data.knowledgeSourceIds).toContain(binding.id);

    // Step 5 — ask about Gentic; agent knowledge context + hybrid retrieval should mention Gentic
    const sessionKnowledge = await fetchInitialPromptContext({
      tenantId: authState.tenantId,
      userId: authState.userId,
      agentId,
      knowledgeCollectionId: collection.id,
    });
    expect(sessionKnowledge.regions.length).toBeGreaterThan(0);
    expect(sessionKnowledge.regions.some((region) => /gentic/i.test(region.content))).toBe(true);

    const answer = await askHybridKnowledgeQuestion({
      tenantId: authState.tenantId,
      userId: authState.userId,
      knowledgeCollectionId: collection.id,
      query: 'What is Gentic?',
    });
    expect(answer).toMatch(/gentic/i);
    expect(answer).toMatch(/askable/i);
  });
});
