/**
 * Start a website sitemap crawl for an existing fixture user (or explicit env).
 *
 * Usage:
 *   cd apps/askable
 *   ASKABLE_BASE_URL=https://askable.gentic.in \
 *     npx tsx scripts/prod-start-website-crawl.ts
 *
 * Reads scripts/fixtures/latest-onboarding-fixture.json by default.
 *
 * Env overrides:
 *   FIXTURE_PATH           path to onboarding fixture JSON
 *   FIXTURE_EMAIL / FIXTURE_PASSWORD
 *   FIXTURE_SITE_URL / FIXTURE_TENANT_ID / FIXTURE_KNOWLEDGE_COLLECTION_ID
 *   FIXTURE_CRAWL_MODE     default SITEMAP
 *   FIXTURE_MAX_PAGES      default 5
 */
import fs from 'fs';
import path from 'path';
import { config } from 'dotenv';

const appRoot = path.join(__dirname, '..');
config({ path: path.join(appRoot, '.env') });
const envName = process.env.ASKABLE_AUDIT_ENV?.trim() || 'development';
config({ path: path.join(appRoot, `.env.${envName}`) });

const ASKABLE_BASE_URL = (
  process.env.ASKABLE_BASE_URL?.trim() || 'https://askable.gentic.in'
).replace(/\/+$/, '');
const DEFAULT_FIXTURE_PATH = path.join(__dirname, 'fixtures', 'latest-onboarding-fixture.json');
const FIXTURE_PATH = process.env.FIXTURE_PATH?.trim() || DEFAULT_FIXTURE_PATH;
const CRAWL_MODE = process.env.FIXTURE_CRAWL_MODE?.trim() || 'SITEMAP';
const MAX_PAGES = Number.parseInt(process.env.FIXTURE_MAX_PAGES ?? '5', 10) || 5;

type OnboardingFixture = {
  email?: string;
  password?: string;
  tenantId?: string;
  siteRootUrl?: string;
  knowledgeCollectionId?: string;
};

function log(message: string): void {
  console.log(`[${new Date().toISOString().slice(11, 19)}] ${message}`);
}

function loadFixture(): OnboardingFixture {
  if (!fs.existsSync(FIXTURE_PATH)) {
    return {};
  }
  return JSON.parse(fs.readFileSync(FIXTURE_PATH, 'utf8')) as OnboardingFixture;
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
  const res = await fetch(`${ASKABLE_BASE_URL}${urlPath}`, { ...init, headers });
  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(
      `${init.method ?? 'GET'} ${urlPath} HTTP ${res.status}: ${JSON.stringify(json).slice(0, 800)}`,
    );
  }
  return json;
}

async function login(email: string, password: string): Promise<string> {
  log(`Logging in as ${email}…`);
  const result = await httpJson<{
    success?: boolean;
    session?: { access_token?: string };
    error?: string;
  }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  const token = result.session?.access_token?.trim() ?? '';
  if (!token) {
    throw new Error(`Login failed: ${JSON.stringify(result)}`);
  }
  return token;
}

async function main(): Promise<void> {
  const fixture = loadFixture();
  const email = process.env.FIXTURE_EMAIL?.trim() || fixture.email;
  const password = process.env.FIXTURE_PASSWORD?.trim() || fixture.password;
  const siteRootUrl = process.env.FIXTURE_SITE_URL?.trim() || fixture.siteRootUrl;
  const knowledgeCollectionId =
    process.env.FIXTURE_KNOWLEDGE_COLLECTION_ID?.trim() || fixture.knowledgeCollectionId;
  const tenantId = process.env.FIXTURE_TENANT_ID?.trim() || fixture.tenantId;

  if (!email || !password || !siteRootUrl || !knowledgeCollectionId) {
    throw new Error(
      'Missing email/password/siteRootUrl/knowledgeCollectionId — set env or provide fixture JSON',
    );
  }

  log(`Askable: ${ASKABLE_BASE_URL}`);
  log(`Site: ${siteRootUrl}  mode=${CRAWL_MODE}  maxPages=${MAX_PAGES}`);
  if (tenantId) {
    log(`Tenant: ${tenantId}`);
  }

  const token = await login(email, password);

  log('Starting crawl…');
  const result = await httpJson<{
    success?: boolean;
    job?: { id?: string; status?: string };
    sourceBindingId?: string;
    wmInstanceId?: string;
    error?: string;
  }>('/api/askable/admin/knowledge/crawl', {
    method: 'POST',
    token,
    body: JSON.stringify({
      siteRootUrl,
      knowledgeCollectionId,
      collectionKey: 'website',
      collectionName: 'Website Sources',
      crawlMode: CRAWL_MODE,
      maxPages: MAX_PAGES,
      skipWmRegistration: true,
      autoAdvance: false,
    }),
  });

  const jobId = result.job?.id;
  log(`✅ Crawl enqueued${jobId ? `: jobId=${jobId}` : ''}`);
  if (result.sourceBindingId) {
    log(`   sourceBindingId=${result.sourceBindingId}`);
  }
  if (result.wmInstanceId) {
    log(`   wmInstanceId=${result.wmInstanceId}`);
  }

  if (fs.existsSync(FIXTURE_PATH)) {
    const updated = {
      ...fixture,
      crawlJobId: jobId ?? null,
      lastCrawlStartedAt: new Date().toISOString(),
      crawlMode: CRAWL_MODE,
      maxPages: MAX_PAGES,
    };
    fs.writeFileSync(FIXTURE_PATH, `${JSON.stringify(updated, null, 2)}\n`);
    log(`Updated fixture: ${FIXTURE_PATH}`);
  }

  if (tenantId && jobId) {
    const ksBase = (
      process.env.KNOWLEDGE_SOURCE_BASE_URL?.trim() ||
      process.env.NEXT_PUBLIC_KNOWLEDGE_SOURCE_BASE_URL?.trim() ||
      (ASKABLE_BASE_URL.includes('gentic.in') ? 'https://ks.gentic.in' : 'http://localhost:3050')
    ).replace(/\/+$/, '');
    log(`Status: ${ksBase}/api/ingest/status?tenantId=${tenantId}&jobId=${jobId}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
