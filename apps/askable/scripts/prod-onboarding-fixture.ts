/**
 * Prod fixture: sign up → add website → create sales website agent.
 * Leaves all created data in place for manual login and playground testing.
 *
 * Usage:
 *   cd apps/askable
 *   ASKABLE_AUDIT_ENV=production ASKABLE_BASE_URL=https://askable.gentic.in \
 *     npx tsx scripts/prod-onboarding-fixture.ts
 *
 * Env:
 *   ASKABLE_BASE_URL       (default https://askable.gentic.in)
 *   ASKABLE_AUDIT_ENV      loads .env.<name> for optional DB verification
 *   FIXTURE_EMAIL          optional fixed email (default onboard-fixture-<epoch>@gentic.in)
 *   FIXTURE_PASSWORD       optional password
 *   FIXTURE_SITE_URL       website root (default https://www.gentic.in)
 *   FIXTURE_SKIP_CRAWL=1   skip crawl (add-website only creates collection metadata)
 *   FIXTURE_CRAWL_MODE     BASIC | SITEMAP | FULL_SITE (default SITEMAP)
 *   FIXTURE_MAX_PAGES      default 5
 */
import fs from 'fs';
import path from 'path';
import { config } from 'dotenv';

const appRoot = path.join(__dirname, '..');
config({ path: path.join(appRoot, '.env') });
const envName = process.env.ASKABLE_AUDIT_ENV?.trim() || 'development';
config({ path: path.join(appRoot, `.env.${envName}`) });
process.env.PRISMA_REDIS_CACHE = 'false';
delete process.env.REDIS_URL;

const ASKABLE_BASE_URL = (
  process.env.ASKABLE_BASE_URL?.trim() || 'https://askable.gentic.in'
).replace(/\/+$/, '');
const RUN_ID = process.env.FIXTURE_RUN_ID?.trim() || String(Date.now());
const FIXTURE_EMAIL =
  process.env.FIXTURE_EMAIL?.trim() || `onboard-fixture-${RUN_ID}@gentic.in`;
const FIXTURE_PASSWORD =
  process.env.FIXTURE_PASSWORD?.trim() || `Onboard-Fixture-${RUN_ID}!Aa1`;
const FIXTURE_NAME = process.env.FIXTURE_NAME?.trim() || 'Onboarding Fixture User';
const FIXTURE_SITE_URL =
  process.env.FIXTURE_SITE_URL?.trim() || 'https://www.gentic.in';
const SKIP_CRAWL = process.env.FIXTURE_SKIP_CRAWL === '1';
const CRAWL_MODE = process.env.FIXTURE_CRAWL_MODE?.trim() || 'SITEMAP';
const MAX_PAGES = Number.parseInt(process.env.FIXTURE_MAX_PAGES ?? '5', 10) || 5;
const AGENT_ID = `onboard-fixture-${RUN_ID}`.toLowerCase().replace(/[^a-z0-9_-]/g, '-');

const FIXTURE_DIR = path.join(__dirname, 'fixtures');
const FIXTURE_PATH = path.join(FIXTURE_DIR, 'latest-onboarding-fixture.json');

function log(message: string): void {
  console.log(`[${new Date().toISOString().slice(11, 19)}] ${message}`);
}

function domainFromSiteUrl(siteRootUrl: string): string {
  return new URL(siteRootUrl).hostname;
}

function allowedDomainsForSite(siteRootUrl: string): string[] {
  const host = domainFromSiteUrl(siteRootUrl);
  const domains = new Set<string>([host]);
  if (host.startsWith('www.')) {
    domains.add(host.slice(4));
  } else {
    domains.add(`www.${host}`);
  }
  return [...domains];
}

async function httpJson<T>(
  urlPath: string,
  init: RequestInit & { token?: string } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  };
  if (init.token) {
    headers.Authorization = `Bearer ${init.token}`;
  }
  const res = await fetch(`${ASKABLE_BASE_URL}${urlPath}`, {
    ...init,
    headers,
  });
  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(
      `${init.method ?? 'GET'} ${urlPath} HTTP ${res.status}: ${JSON.stringify(json).slice(0, 500)}`,
    );
  }
  return json;
}

async function signUp(): Promise<{
  tenantId: string;
  userId: string;
  accessToken: string;
}> {
  log('Signing up new user…');
  const signup = await httpJson<{
    success?: boolean;
    user?: { id: string; tenantId: string; email: string };
    session?: { access_token?: string };
    error?: string;
  }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: FIXTURE_EMAIL,
      password: FIXTURE_PASSWORD,
      name: FIXTURE_NAME,
    }),
  });

  if (!signup.success || !signup.user?.id || !signup.user.tenantId) {
    throw new Error(`Signup failed: ${JSON.stringify(signup)}`);
  }

  let accessToken = signup.session?.access_token?.trim() ?? '';
  if (!accessToken) {
    log('No session from signup — trying login…');
    const login = await httpJson<{
      success?: boolean;
      session?: { access_token?: string };
      error?: string;
    }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: FIXTURE_EMAIL, password: FIXTURE_PASSWORD }),
    });
    accessToken = login.session?.access_token?.trim() ?? '';
  }

  if (!accessToken) {
    throw new Error(
      'No access_token (Supabase email confirmation may be required on this environment).',
    );
  }

  return {
    tenantId: signup.user.tenantId,
    userId: signup.user.id,
    accessToken,
  };
}

async function addWebsite(
  token: string,
  siteRootUrl: string,
): Promise<{
  tenantId: string;
  domain: string;
  knowledgeCollectionId: string;
}> {
  log(`Adding website ${siteRootUrl}…`);
  const result = await httpJson<{
    success?: boolean;
    tenantId?: string;
    domain?: string;
    knowledgeCollectionId?: string;
    error?: string;
  }>('/api/askable/admin/tenants', {
    method: 'POST',
    token,
    body: JSON.stringify({
      action: 'add-website',
      siteRootUrl,
    }),
  });

  if (!result.success || !result.tenantId || !result.knowledgeCollectionId) {
    throw new Error(`add-website failed: ${JSON.stringify(result)}`);
  }

  return {
    tenantId: result.tenantId,
    domain: result.domain ?? domainFromSiteUrl(siteRootUrl),
    knowledgeCollectionId: result.knowledgeCollectionId,
  };
}

async function startCrawl(
  token: string,
  input: {
    tenantId: string;
    siteRootUrl: string;
    knowledgeCollectionId: string;
  },
): Promise<{ jobId?: string }> {
  log(`Starting ${CRAWL_MODE} crawl (maxPages=${MAX_PAGES})…`);
  const result = await httpJson<{
    success?: boolean;
    job?: { id?: string };
    sourceBindingId?: string;
    error?: string;
  }>('/api/askable/admin/knowledge/crawl', {
    method: 'POST',
    token,
    body: JSON.stringify({
      siteRootUrl: input.siteRootUrl,
      knowledgeCollectionId: input.knowledgeCollectionId,
      collectionKey: 'website',
      collectionName: 'Website Sources',
      crawlMode: CRAWL_MODE,
      maxPages: MAX_PAGES,
      skipWmRegistration: true,
      autoAdvance: false,
    }),
  });

  if (!result.success) {
    throw new Error(`Crawl start failed: ${JSON.stringify(result)}`);
  }

  return {
    jobId: result.job?.id,
    sourceBindingId: result.sourceBindingId,
  };
}

async function listKnowledgeBindings(
  token: string,
  tenantId: string,
): Promise<Array<{ id: string; canonicalUrl: string }>> {
  const qs = `?tenantId=${encodeURIComponent(tenantId)}`;
  const result = await httpJson<{
    bindings?: Array<{ id: string; canonicalUrl: string }>;
  }>(`/api/askable/admin/knowledge/collections${qs}`, {
    method: 'GET',
    token,
  });
  return result.bindings ?? [];
}

async function createAgent(input: {
  token: string;
  tenantId: string;
  userId: string;
  siteRootUrl: string;
  knowledgeCollectionId: string;
  knowledgeSourceIds: string[];
}): Promise<string> {
  const domain = domainFromSiteUrl(input.siteRootUrl);
  log(`Creating website agent ${AGENT_ID}…`);

  const result = await httpJson<{
    success?: boolean;
    data?: { id: string };
    error?: string;
  }>('/api/create-agent', {
    method: 'POST',
    token: input.token,
    body: JSON.stringify({
      id: AGENT_ID,
      name: `${domain} Sales Agent`,
      tenantId: input.tenantId,
      userId: input.userId,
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
        enableWorkflowTools: true,
        knowledgeCollectionId: input.knowledgeCollectionId,
        knowledgeGraphTenantId: input.tenantId,
        knowledgeGraphUserId: input.userId,
        allowedDomains: allowedDomainsForSite(input.siteRootUrl),
      },
      knowledgeSourceIds: input.knowledgeSourceIds,
    }),
  });

  const agentId = result.data?.id ?? AGENT_ID;
  if (!agentId) {
    throw new Error(`Agent create failed: ${JSON.stringify(result)}`);
  }
  return agentId;
}

async function verifyWithDb(tenantId: string, agentId: string): Promise<void> {
  if (!process.env.DATABASE_URL?.trim()) {
    return;
  }
  try {
    const { default: prisma } = await import('@repo/database');
    const [tenant, agent, collections] = await Promise.all([
      prisma.askbTenant.findUnique({ where: { tenantId } }),
      prisma.askbAgent.findUnique({ where: { id: agentId } }),
      prisma.askbKnowledgeCollection.count({ where: { tenantId } }),
    ]);
    log('=== DB verification ===');
    console.log({
      tenant: tenant ? { tenantId: tenant.tenantId, domain: tenant.domain, siteRootUrl: tenant.siteRootUrl } : null,
      agent: agent ? { id: agent.id, name: agent.name, status: agent.status } : null,
      collectionCount: collections,
    });
    await prisma.$disconnect();
  } catch (error) {
    log(`DB verification skipped: ${error instanceof Error ? error.message : String(error)}`);
  }
}

async function main(): Promise<void> {
  log(`Askable base: ${ASKABLE_BASE_URL}`);
  log(`Email: ${FIXTURE_EMAIL}`);
  log(`Site: ${FIXTURE_SITE_URL}`);

  const { userId, accessToken } = await signUp();
  const website = await addWebsite(accessToken, FIXTURE_SITE_URL);

  let crawlJobId: string | undefined;
  let sourceBindingId: string | undefined;
  if (!SKIP_CRAWL) {
    const crawl = await startCrawl(accessToken, {
      tenantId: website.tenantId,
      siteRootUrl: FIXTURE_SITE_URL,
      knowledgeCollectionId: website.knowledgeCollectionId,
    });
    crawlJobId = crawl.jobId;
    sourceBindingId = crawl.sourceBindingId;
  }

  const bindings = await listKnowledgeBindings(accessToken, website.tenantId);
  const siteBinding = bindings.find(
    (b) => b.canonicalUrl.replace(/\/$/, '') === FIXTURE_SITE_URL.replace(/\/$/, ''),
  );
  const knowledgeSourceIds = sourceBindingId
    ? [sourceBindingId]
    : siteBinding
      ? [siteBinding.id]
      : [];

  const agentId = await createAgent({
    token: accessToken,
    tenantId: website.tenantId,
    userId,
    siteRootUrl: FIXTURE_SITE_URL,
    knowledgeCollectionId: website.knowledgeCollectionId,
    knowledgeSourceIds,
  });

  await verifyWithDb(website.tenantId, agentId);

  const fixture = {
    createdAt: new Date().toISOString(),
    askableBaseUrl: ASKABLE_BASE_URL,
    email: FIXTURE_EMAIL,
    password: FIXTURE_PASSWORD,
    userId,
    tenantId: website.tenantId,
    domain: website.domain,
    siteRootUrl: FIXTURE_SITE_URL,
    knowledgeCollectionId: website.knowledgeCollectionId,
    knowledgeSourceIds,
    sourceBindingId: sourceBindingId ?? null,
    crawlJobId: crawlJobId ?? null,
    agentId,
    loginUrl: `${ASKABLE_BASE_URL}/login`,
    dashboardUrl: `${ASKABLE_BASE_URL}/askable`,
    agentsUrl: `${ASKABLE_BASE_URL}/askable/agents`,
    knowledgeUrl: `${ASKABLE_BASE_URL}/askable/knowledge`,
    playgroundUrl: `${ASKABLE_BASE_URL}/playground/${agentId}`,
  };

  fs.mkdirSync(FIXTURE_DIR, { recursive: true });
  fs.writeFileSync(FIXTURE_PATH, `${JSON.stringify(fixture, null, 2)}\n`);

  log(`Fixture saved: ${FIXTURE_PATH}`);
  console.log('\n=== Credentials (data kept — do not commit fixture file) ===');
  console.log(JSON.stringify(fixture, null, 2));
  log('Done. User, website workspace, and agent are left in place.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
