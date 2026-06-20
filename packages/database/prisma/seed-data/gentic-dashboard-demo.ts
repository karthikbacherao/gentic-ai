/**
 * Gentic Dashboard demo fixture (GD-17a).
 *
 * Credentials: demo@gentic.in / demo-password
 * Tenant: gentic-{userId} (per-user, not legacy shared `gentic`)
 *
 * Run:
 *   npm run db:seed:gentic-demo          # development DB (.env.development)
 *   npm run db:seed:gentic-demo:prod     # production DB (.env.production)
 *   cd packages/database
 *   npx dotenv -e .env.development -- tsx prisma/seed-data/gentic-dashboard-demo.ts
 *
 * Optional env:
 *   GENTIC_DEMO_DOCS_DIR  — directory containing Askable*.pdf brochures (default ~/Documents/Gentic)
 *   DASHBOARD_BASE_URL    — call /api/auth/login after seed to ensure Supabase auth user (default http://localhost:3000; set prod dashboard URL for db:seed:gentic-demo:prod)
 *   SKIP_SUPABASE_SIGNUP=1 — skip auth API step
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import prisma from '../prisma';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const DEMO_EMAIL = 'demo@gentic.in';
export const DEMO_PASSWORD = 'demo-password';
export const DEMO_USER_NAME = 'Gentic Demo Operator';
export const DEMO_USER_ID = 'clgdemo000genticdashboard01';

/** Target 30-day platform cost shown on operator overview / billing (USD). */
export const DEMO_PLATFORM_COST_USD_30D = 200;

export const DEMO_WEBSITES = [
  'https://www.gentic.in',
  'https://askable.gentic.in',
  'https://docs.gentic.in',
  'https://github.com/gentic-ai/askable-widget',
  'https://www.gentic.in/blog',
] as const;

export const DEMO_DOCUMENTS = [
  'Askable - E-Commerce Brochure.pdf',
  'Askable - Real Estate Brochure 1.pdf',
  'Askable - Real Estate Comparison.pdf',
  'Askable by Gentic AI - Brochure.pdf',
  'Askable ICP.pdf',
  'Askable-Brochure-RealEstate.pdf',
  'Askable-Logo.pdf',
] as const;

const FIXTURE_DOCS_DIR = path.join(__dirname, 'fixtures', 'gentic-dashboard-demo', 'documents');

const IDS = {
  user: DEMO_USER_ID,
  tenant: `gentic-${DEMO_USER_ID}`,
  collections: {
    genticWeb: 'gd-demo-col-gentic-web',
    askableProduct: 'gd-demo-col-askable-product',
    brochures: 'gd-demo-col-brochures',
  },
  agents: {
    websiteConcierge: 'gd-demo-agent-website-concierge',
    askableExpert: 'gd-demo-agent-askable-expert',
    realEstate: 'gd-demo-agent-real-estate',
    ecommerce: 'gd-demo-agent-ecommerce',
    docsHelper: 'gd-demo-agent-docs-helper',
    leadQualification: 'gd-demo-agent-lead-qual',
    complianceGuide: 'gd-demo-agent-compliance',
    hrAssistant: 'gd-demo-agent-hr',
  },
  workflow: {
    definitionKey: 'gd-demo-lead-followup',
    definitionVersion: '1.0.0',
    instanceRunning: 'gd-demo-wm-inst-running',
    instanceCompleted: 'gd-demo-wm-inst-completed',
  },
  integration: {
    hubspot: 'gd-demo-int-hubspot',
    profile: 'gd-demo-int-profile-hubspot',
    sendgrid: 'gd-demo-int-sendgrid',
    sendgridProfile: 'gd-demo-int-profile-sendgrid',
  },
  schedule: 'gd-demo-schedule-daily-sync',
  task: 'gd-demo-task-billing-1',
  apiKey: 'gd-demo-api-key',
} as const;

function logStep(message: string): void {
  console.log(`[${new Date().toISOString().slice(11, 19)}] ${message}`);
}

async function logStepDuration<T>(label: string, fn: () => Promise<T>): Promise<T> {
  logStep(`${label}…`);
  const started = Date.now();
  try {
    const result = await fn();
    logStep(`${label} done (${Date.now() - started}ms)`);
    return result;
  } catch (error) {
    logStep(`${label} failed after ${Date.now() - started}ms`);
    throw error;
  }
}

function maskDatabaseUrl(url: string | undefined): string {
  if (!url) return '(not set)';
  try {
    const parsed = new URL(url);
    return `${parsed.protocol}//${parsed.username ? `${parsed.username}@` : ''}${parsed.host}${parsed.pathname}`;
  } catch {
    return '(invalid DATABASE_URL)';
  }
}

async function verifyDatabaseConnectivity(): Promise<void> {
  logStep(`DATABASE_URL host: ${maskDatabaseUrl(process.env.DATABASE_URL)}`);
  if (process.env.PRISMA_REDIS_CACHE === 'true') {
    logStep(`PRISMA_REDIS_CACHE enabled (REDIS_URL=${process.env.REDIS_URL ? 'set' : 'missing'})`);
  }
  await logStepDuration('Database ping (SELECT 1)', () => prisma.$queryRaw`SELECT 1`);
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function daysAgo(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

function hoursAgo(hours: number): Date {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

function tinyEmbedding(seed: number): number[] {
  return Array.from({ length: 8 }, (_, index) => Math.sin(seed + index));
}

function resolveDocumentPath(fileName: string): string | null {
  const candidates = [
    path.join(FIXTURE_DOCS_DIR, fileName),
    path.join(process.env.GENTIC_DEMO_DOCS_DIR?.trim() || path.join(os.homedir(), 'Documents', 'Gentic'), fileName),
  ];
  for (const candidate of candidates) {
    try {
      logStep(`Checking document path: ${candidate}`);
      if (fs.existsSync(candidate)) {
        logStep(`Found document: ${fileName}`);
        return candidate;
      }
    } catch (error) {
      logStep(`Skipped document path (${candidate}): ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  logStep(`Document not found locally (using placeholder metadata): ${fileName}`);
  return null;
}

async function ensureSupabaseAuthUser(): Promise<void> {
  if (process.env.SKIP_SUPABASE_SIGNUP === '1') {
    logStep('Skipping Supabase signup (SKIP_SUPABASE_SIGNUP=1)');
    return;
  }
  const base = (process.env.DASHBOARD_BASE_URL?.trim() || 'http://localhost:3000').replace(/\/+$/, '');
  logStep(`Ensuring Supabase auth user via ${base}/api/auth/login…`);
  try {
    const res = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
        name: DEMO_USER_NAME,
      }),
    });
    const json = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string };
    if (!res.ok || !json.success) {
      console.warn(
        `WARN: Supabase signup/login for ${DEMO_EMAIL} failed (${res.status}): ${json.error ?? 'unknown'} — run dashboard locally or set SKIP_SUPABASE_SIGNUP=1`,
      );
      return;
    }
    logStep(`Supabase auth user ensured via ${base}/api/auth/login`);
  } catch (error) {
    console.warn(`WARN: Could not reach dashboard auth API (${base}):`, error);
  }
}

async function seedDemoUser() {
  logStep(`Upserting demo user ${DEMO_EMAIL}…`);
  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {
      name: DEMO_USER_NAME,
      isActive: true,
      appProduct: 'gentic-dashboard',
    },
    create: {
      id: DEMO_USER_ID,
      email: DEMO_EMAIL,
      name: DEMO_USER_NAME,
      isActive: true,
      appProduct: 'gentic-dashboard',
      credits: 500,
    },
  });

  const tenantId = `gentic-${user.id}`;
  const userId = user.id;
  logStep(`Demo user ready (id=${userId}, tenant=${tenantId})`);

  logStep('Upserting AskbTenant…');
  await prisma.askbTenant.upsert({
    where: { tenantId },
    update: { label: 'Gentic Demo Workspace', domain: 'gentic.in', siteRootUrl: 'https://www.gentic.in' },
    create: {
      tenantId,
      ownerUserId: userId,
      label: 'Gentic Demo Workspace',
      domain: 'gentic.in',
      siteRootUrl: 'https://www.gentic.in',
    },
  });

  logStep('Upserting demo team roles…');
  await prisma.askbUserRole.upsert({
    where: { email_tenantId: { email: DEMO_EMAIL, tenantId } },
    update: { role: 'admin', isActive: true },
    create: { email: DEMO_EMAIL, role: 'admin', tenantId, isActive: true },
  });

  await prisma.askbUserRole.upsert({
    where: { email_tenantId: { email: 'demo.manager@gentic.in', tenantId } },
    update: { role: 'manager', isActive: true },
    create: { email: 'demo.manager@gentic.in', role: 'manager', tenantId, isActive: true },
  });

  await prisma.askbUserRole.upsert({
    where: { email_tenantId: { email: 'demo.viewer@gentic.in', tenantId } },
    update: { role: 'viewer', isActive: true },
    create: { email: 'demo.viewer@gentic.in', role: 'viewer', tenantId, isActive: true },
  });

  return { userId, tenantId };
}

async function seedSettings(tenantId: string, userId: string) {
  const settingsEntries: Array<{ key: string; value: unknown }> = [
    {
      key: 'operator.defaults',
      value: {
        model: 'gpt-4o-mini',
        voiceEnabled: true,
        showVideos: true,
        showFollowups: true,
        theme: 'dashboard',
        colorMode: 'dark',
        uiThemeId: 'dashboard',
        sizing: 'compact',
        primaryColor: '#1976d2',
        secondaryColor: '#9c27b0',
        borderRadius: 8,
      },
    },
    {
      key: 'notifications',
      value: {
        emailAlerts: true,
        workflowFailures: true,
        integrationErrors: true,
        weeklyDigest: true,
      },
    },
    {
      key: 'branding',
      value: {
        productName: 'Gentic Demo',
        logoUrl: 'https://www.gentic.in/logo.png',
        supportEmail: 'support@gentic.in',
      },
    },
  ];

  for (const entry of settingsEntries) {
    await prisma.askbSettings.upsert({
      where: {
        tenantId_userId_key: { tenantId, userId: 'system', key: entry.key },
      },
      update: { value: JSON.stringify(entry.value) },
      create: {
        tenantId,
        userId: 'system',
        key: entry.key,
        value: JSON.stringify(entry.value),
      },
    });
  }

  await prisma.apiKey.upsert({
    where: { key: 'gd-demo-sk-live-7f3a9c2e1b4d6f8a0c3e5b7d9f1a3c5e' },
    update: { name: 'Gentic Demo API Key', userId },
    create: {
      id: IDS.apiKey,
      key: 'gd-demo-sk-live-7f3a9c2e1b4d6f8a0c3e5b7d9f1a3c5e',
      name: 'Gentic Demo API Key',
      userId,
    },
  });
}

async function seedCollections(tenantId: string, userId: string) {
  const collections = [
    {
      id: IDS.collections.genticWeb,
      key: 'gentic-web',
      name: 'Gentic Web Properties',
      description: 'Marketing site, blog, docs, and GitHub widget repository.',
      isDefault: true,
    },
    {
      id: IDS.collections.askableProduct,
      key: 'askable-product',
      name: 'Askable Product',
      description: 'Askable marketing site and product positioning.',
      isDefault: false,
    },
    {
      id: IDS.collections.brochures,
      key: 'askable-brochures',
      name: 'Askable Brochures & ICP',
      description: 'PDF brochures, ICP, and brand assets for sales enablement.',
      isDefault: false,
    },
  ];

  for (const collection of collections) {
    await prisma.askbKnowledgeCollection.upsert({
      where: { id: collection.id },
      update: {
        name: collection.name,
        description: collection.description,
        status: 'active',
        isDefault: collection.isDefault,
      },
      create: {
        id: collection.id,
        tenantId,
        userId,
        key: collection.key,
        name: collection.name,
        description: collection.description,
        status: 'active',
        isDefault: collection.isDefault,
        crawlMode: 'SITEMAP',
        maxPages: 25,
        metadata: { seed: 'gentic-dashboard-demo' },
      },
    });

    await prisma.askbKnowledgePublication.upsert({
      where: { knowledgeCollectionId: collection.id },
      update: {
        sourceDocumentCount: collection.id === IDS.collections.brochures ? 7 : 5,
        sourceChunkCount: collection.id === IDS.collections.brochures ? 42 : 28,
        latestHandedOffAt: hoursAgo(6),
        latestProcessedAt: hoursAgo(5),
        lagSeconds: 120,
        isDegradedRead: false,
        publishedAt: daysAgo(1),
        manifestJson: { version: 1, collectionKey: collection.key },
      },
      create: {
        id: `gd-demo-pub-${collection.key}`,
        tenantId,
        userId,
        knowledgeCollectionId: collection.id,
        manifestJson: { version: 1, collectionKey: collection.key },
        sourceDocumentCount: collection.id === IDS.collections.brochures ? 7 : 5,
        sourceChunkCount: collection.id === IDS.collections.brochures ? 42 : 28,
        latestHandedOffAt: hoursAgo(6),
        latestProcessedAt: hoursAgo(5),
        lagSeconds: 120,
        isDegradedRead: false,
        publishedAt: daysAgo(1),
      },
    });
  }
}

async function seedWebsiteBindings(tenantId: string, userId: string) {
  for (const url of DEMO_WEBSITES) {
    const recordId = slug(url);
    const collectionId =
      url.includes('askable.gentic.in') ? IDS.collections.askableProduct : IDS.collections.genticWeb;
    const bindingId = `gd-demo-bind-web-${recordId}`;

    await prisma.askbSourceBinding.upsert({
      where: {
        askb_source_binding_tenant_source_record: {
          tenantId,
          sourceType: 'WEBSITE_URL',
          recordId,
        },
      },
      update: {
        canonicalUrl: url,
        status: 'active',
        knowledgeCollectionId: collectionId,
        lastSyncedAt: hoursAgo(12),
        metadata: { seed: 'gentic-dashboard-demo', url },
      },
      create: {
        id: bindingId,
        tenantId,
        userId,
        knowledgeCollectionId: collectionId,
        sourceType: 'WEBSITE_URL',
        recordId,
        canonicalUrl: url,
        status: 'active',
        crawlMode: url.includes('github.com') ? 'BASIC' : 'SITEMAP',
        maxPages: url.includes('blog') ? 40 : 20,
        lastSyncedAt: hoursAgo(12),
        metadata: { seed: 'gentic-dashboard-demo', url },
      },
    });
  }
}

async function seedDocumentBindings(tenantId: string, userId: string) {
  logStep(`Seeding ${DEMO_DOCUMENTS.length} document bindings…`);
  for (const fileName of DEMO_DOCUMENTS) {
    logStep(`Document binding: ${fileName}`);
    const recordId = slug(fileName.replace(/\.pdf$/i, ''));
    const bindingId = `gd-demo-bind-doc-${recordId}`;
    const localPath = resolveDocumentPath(fileName);
    const sizeBytes = localPath ? fs.statSync(localPath).size : 512_000;

    await prisma.askbSourceBinding.upsert({
      where: {
        askb_source_binding_tenant_source_record: {
          tenantId,
          sourceType: 'FILE_UPLOAD',
          recordId,
        },
      },
      update: {
        status: 'active',
        knowledgeCollectionId: IDS.collections.brochures,
        lastSyncedAt: hoursAgo(24),
        metadata: {
          seed: 'gentic-dashboard-demo',
          fileName,
          localPath: localPath ?? null,
          mimeType: 'application/pdf',
          sizeBytes,
        },
      },
      create: {
        id: bindingId,
        tenantId,
        userId,
        knowledgeCollectionId: IDS.collections.brochures,
        sourceType: 'FILE_UPLOAD',
        recordId,
        status: 'active',
        lastSyncedAt: hoursAgo(24),
        metadata: {
          seed: 'gentic-dashboard-demo',
          fileName,
          localPath: localPath ?? null,
          mimeType: 'application/pdf',
          sizeBytes,
        },
      },
    });

    const seedFullPipeline =
      fileName.includes('ICP') ||
      fileName.includes('Real Estate Comparison') ||
      fileName.includes('E-Commerce Brochure');
    if (seedFullPipeline) {
      logStep(`Ingest pipeline: ${fileName}`);
      await seedIngestPipelineForDocument({
        tenantId,
        userId,
        bindingId,
        recordId,
        fileName,
        sizeBytes,
        withPii: fileName.includes('ICP') || fileName.includes('Real Estate'),
      });
    }
  }
}

async function seedIngestPipelineForDocument(input: {
  tenantId: string;
  userId: string;
  bindingId: string;
  recordId: string;
  fileName: string;
  sizeBytes: number;
  withPii: boolean;
}) {
  const artifactId = `gd-demo-artifact-${input.recordId}`;
  const jobId = `gd-demo-job-${input.recordId}`;
  const extractionId = `gd-demo-extract-${input.recordId}`;
  const transformId = `gd-demo-transform-${input.recordId}`;
  const sourceDocumentId = `gd-demo-srcdoc-${input.recordId}`;
  const contentHash = `gd-demo-hash-${input.recordId}`;

  logStep(`  → ingest artifact ${input.fileName}`);
  await prisma.askbIngestArtifact.upsert({
    where: { id: artifactId },
    update: {
      fileName: input.fileName,
      sizeBytes: input.sizeBytes,
      status: 'stored',
    },
    create: {
      id: artifactId,
      tenantId: input.tenantId,
      userId: input.userId,
      knowledgeCollectionId: IDS.collections.brochures,
      sourceBindingId: input.bindingId,
      contentRef: `seed://gentic-dashboard-demo/documents/${input.fileName}`,
      contentHash,
      fileName: input.fileName,
      mimeType: 'application/pdf',
      sizeBytes: input.sizeBytes,
      status: 'stored',
      metadata: { seed: 'gentic-dashboard-demo' },
    },
  });

  await prisma.askbIngestJob.upsert({
    where: { id: jobId },
    update: { status: 'COMPLETED', completedAt: hoursAgo(20) },
    create: {
      id: jobId,
      tenantId: input.tenantId,
      userId: input.userId,
      jobType: 'INGEST_FILE',
      status: 'COMPLETED',
      correlationId: `gd-demo-corr-${input.recordId}`,
      idempotencyKey: `gd-demo-idem-${input.recordId}`,
      sourceBindingId: input.bindingId,
      ingestArtifactId: artifactId,
      startedAt: hoursAgo(21),
      completedAt: hoursAgo(20),
      payload: { fileName: input.fileName },
    },
  });

  const markdown = `# ${input.fileName}\n\nDemo brochure content for Gentic Dashboard fixture.\n\nContact: demo@gentic.in\nPhone: +1-555-0100\nSSN token: [REDACTED-SSN-001]`;
  await prisma.askbIngestExtraction.upsert({
    where: { id: extractionId },
    update: { markdown },
    create: {
      id: extractionId,
      tenantId: input.tenantId,
      userId: input.userId,
      ingestArtifactId: artifactId,
      ingestJobId: jobId,
      documentClass: 'brochure',
      profileId: 'quick-extract-v1',
      markdown,
      metadata: { seed: 'gentic-dashboard-demo' },
    },
  });

  const redactionCount = input.withPii ? 3 : 1;
  const mappingCount = input.withPii ? 2 : 0;
  await prisma.askbIngestTransform.upsert({
    where: { id: transformId },
    update: { redactionCount, mappingCount },
    create: {
      id: transformId,
      tenantId: input.tenantId,
      userId: input.userId,
      ingestExtractionId: extractionId,
      ingestArtifactId: artifactId,
      ingestJobId: jobId,
      transformedMarkdown: markdown.replace('demo@gentic.in', '[EMAIL-TOKEN-001]'),
      redactionCount,
      mappingCount,
      metadata: { seed: 'gentic-dashboard-demo', lane: 'de-identification' },
    },
  });

  if (input.withPii) {
    await prisma.askbIngestDeidMapping.upsert({
      where: {
        askb_ingest_deid_mapping_token: {
          ingestTransformId: transformId,
          token: '[EMAIL-TOKEN-001]',
        },
      },
      update: {},
      create: {
        id: `gd-demo-deid-${input.recordId}-email`,
        tenantId: input.tenantId,
        userId: input.userId,
        ingestTransformId: transformId,
        token: '[EMAIL-TOKEN-001]',
        kind: 'email',
        originalValue: 'demo@gentic.in',
      },
    });
  }

  await prisma.askbIngestChunk.upsert({
    where: {
      askb_ingest_chunk_transform_index: {
        ingestTransformId: transformId,
        chunkIndex: 0,
      },
    },
    update: {},
    create: {
      id: `gd-demo-chunk-${input.recordId}-0`,
      tenantId: input.tenantId,
      userId: input.userId,
      ingestTransformId: transformId,
      ingestArtifactId: artifactId,
      ingestJobId: jobId,
      knowledgeCollectionId: IDS.collections.brochures,
      chunkIndex: 0,
      content: markdown.slice(0, 500),
      embedding: tinyEmbedding(input.recordId.length),
      tokenEstimate: 120,
      provider: 'seed',
    },
  });

  await prisma.askbSourceDocument.upsert({
    where: { id: sourceDocumentId },
    update: { fileName: input.fileName },
    create: {
      id: sourceDocumentId,
      tenantId: input.tenantId,
      userId: input.userId,
      ingestArtifactId: artifactId,
      ingestJobId: jobId,
      ingestTransformId: transformId,
      knowledgeCollectionId: IDS.collections.brochures,
      documentClass: 'brochure',
      fileName: input.fileName,
      contentHash,
      artifactVersion: 1,
      metadata: { seed: 'gentic-dashboard-demo', sourceBindingId: input.bindingId },
    },
  });
}

async function seedAgents(tenantId: string, userId: string) {
  const agents = [
    {
      id: IDS.agents.websiteConcierge,
      name: 'Gentic Website Concierge',
      type: 'qna',
      status: 'active',
      collections: [IDS.collections.genticWeb],
      skills: ['tool-web-search', 'tool-knowledge-retrieval'],
    },
    {
      id: IDS.agents.askableExpert,
      name: 'Askable Product Expert',
      type: 'support',
      status: 'active',
      collections: [IDS.collections.askableProduct, IDS.collections.brochures],
      skills: ['tool-knowledge-retrieval', 'tool-crm-contacts-read'],
    },
    {
      id: IDS.agents.realEstate,
      name: 'Real Estate Advisor',
      type: 'sales',
      status: 'active',
      collections: [IDS.collections.brochures],
      skills: ['tool-knowledge-retrieval', 'tool-lead-capture'],
    },
    {
      id: IDS.agents.ecommerce,
      name: 'E-Commerce Assistant',
      type: 'sales',
      status: 'active',
      collections: [IDS.collections.brochures, IDS.collections.genticWeb],
      skills: ['tool-knowledge-retrieval', 'tool-cart-lookup'],
    },
    {
      id: IDS.agents.docsHelper,
      name: 'Developer Docs Helper',
      type: 'qna',
      status: 'active',
      collections: [IDS.collections.genticWeb],
      skills: ['tool-knowledge-retrieval', 'tool-api-docs'],
    },
    {
      id: IDS.agents.leadQualification,
      name: 'Lead Qualification Bot',
      type: 'lead-generation',
      status: 'active',
      collections: [IDS.collections.askableProduct],
      skills: ['tool-lead-capture', 'tool-crm-contacts-update'],
    },
    {
      id: IDS.agents.complianceGuide,
      name: 'Compliance Guide',
      type: 'support',
      status: 'draft',
      collections: [IDS.collections.brochures],
      skills: ['tool-knowledge-retrieval'],
    },
    {
      id: IDS.agents.hrAssistant,
      name: 'Internal HR Assistant',
      type: 'hr-assistant',
      status: 'inactive',
      collections: [IDS.collections.brochures],
      skills: ['tool-knowledge-retrieval'],
    },
  ];

  for (const agent of agents) {
    await prisma.askbAgent.upsert({
      where: { id: agent.id },
      update: {
        name: agent.name,
        type: agent.type,
        status: agent.status,
        knowledgeSourceIds: agent.collections,
        configuration: {
          knowledgeCollectionIds: agent.collections,
          knowledgeCollectionId: agent.collections[0],
          skillBindings: agent.skills,
          personality: 'Professional and helpful',
          tone: 'friendly',
          language: 'en',
        },
      },
      create: {
        id: agent.id,
        tenantId,
        userId,
        name: agent.name,
        type: agent.type,
        status: agent.status,
        knowledgeSourceIds: agent.collections,
        configuration: {
          knowledgeCollectionIds: agent.collections,
          knowledgeCollectionId: agent.collections[0],
          skillBindings: agent.skills,
          personality: 'Professional and helpful',
          tone: 'friendly',
          language: 'en',
        },
      },
    });
  }
}

async function seedWorkflows(tenantId: string, userId: string) {
  await prisma.askableWmDefinition.upsert({
    where: {
      askable_wm_def_tenant_key_version: {
        tenantId,
        definitionKey: IDS.workflow.definitionKey,
        definitionVersion: IDS.workflow.definitionVersion,
      },
    },
    update: {
      status: 'PUBLISHED',
      sourceMarkdown: `# Lead follow-up

## Trigger
When a new lead is captured on the website.

## Steps
1. Send summary email to the sales team.
2. Update CRM disposition for the lead in HubSpot.
`,
    },
    create: {
      id: 'gd-demo-wm-def-lead-followup',
      tenantId,
      definitionKey: IDS.workflow.definitionKey,
      definitionVersion: IDS.workflow.definitionVersion,
      workflowClass: 'TENANT',
      sourceMarkdown: `# Lead follow-up

## Trigger
When a new lead is captured on the website.

## Steps
1. Send summary email to the sales team.
2. Update CRM disposition for the lead in HubSpot.
`,
      compiledGraphJson: {
        steps: [
          { id: 'send_email', type: 'action' },
          { id: 'update_crm', type: 'action' },
        ],
      },
      registrationSource: 'gentic-dashboard-demo',
      status: 'PUBLISHED',
    },
  });

  const instances = [
    {
      id: IDS.workflow.instanceRunning,
      status: 'RUNNING' as const,
      currentStepId: 'send_email',
      agentId: IDS.agents.leadQualification,
    },
    {
      id: IDS.workflow.instanceCompleted,
      status: 'COMPLETED' as const,
      currentStepId: null,
      agentId: IDS.agents.askableExpert,
    },
  ];

  for (const instance of instances) {
    await prisma.askableWmInstance.upsert({
      where: { id: instance.id },
      update: { status: instance.status, currentStepId: instance.currentStepId },
      create: {
        id: instance.id,
        tenantId,
        userId,
        definitionKey: IDS.workflow.definitionKey,
        definitionVersion: IDS.workflow.definitionVersion,
        status: instance.status,
        currentStepId: instance.currentStepId,
        inputPayloadJson: { leadEmail: 'prospect@example.com', source: 'demo-seed' },
        correlationId: `gd-demo-corr-${instance.id}`,
        idempotencyKey: `gd-demo-idem-${instance.id}`,
        registrationSource: 'gentic-dashboard-demo',
      },
    });

    await prisma.askableWmTransition.upsert({
      where: { askable_wm_transition_instance_seq: { instanceId: instance.id, seq: 1 } },
      update: {},
      create: {
        id: `gd-demo-wm-tr-${instance.id}-1`,
        instanceId: instance.id,
        seq: 1,
        type: 'STEP_STARTED',
        stepId: 'send_email',
        payloadJson: { agentId: instance.agentId },
        actorType: 'system',
        actorId: 'gentic-dashboard-demo',
      },
    });
  }

  await prisma.askbTaskSchedule.upsert({
    where: { id: IDS.schedule },
    update: { status: 'ACTIVE', nextRunAt: hoursAgo(-24) },
    create: {
      id: IDS.schedule,
      tenantId,
      userId,
      agentId: IDS.agents.leadQualification,
      workflowDefinitionKey: IDS.workflow.definitionKey,
      workflowDefinitionVersion: IDS.workflow.definitionVersion,
      scheduleKind: 'CRON',
      cronExpression: '0 9 * * 1-5',
      timeZone: 'Asia/Kolkata',
      status: 'ACTIVE',
      nextRunAt: hoursAgo(-24),
      lastRunAt: hoursAgo(30),
      payloadJson: { channel: 'email' },
      taskDescription: 'Weekday lead follow-up sync',
    },
  });
}

async function seedIntegrations(tenantId: string, userId: string) {
  await prisma.integrationConnection.upsert({
    where: { id: IDS.integration.hubspot },
    update: { status: 'ACTIVE', displayName: 'HubSpot CRM (Demo)' },
    create: {
      id: IDS.integration.hubspot,
      tenantId,
      vendor: 'hubspot',
      displayName: 'HubSpot CRM (Demo)',
      authType: 'API_KEY',
      secretBackend: 'GCP_SECRET_MANAGER',
      secretResourceName: `seed/gentic-demo/hubspot/${tenantId}`,
      keyFingerprintSuffix: 'demo',
      status: 'ACTIVE',
      createdByUserId: userId,
    },
  });

  await prisma.integrationProfile.upsert({
    where: { connectionId: IDS.integration.hubspot },
    update: { cron: '0 */6 * * *' },
    create: {
      id: IDS.integration.profile,
      tenantId,
      connectionId: IDS.integration.hubspot,
      cron: '0 */6 * * *',
      timeZone: 'UTC',
      profileContentHash: 'gd-demo-profile-hash-hubspot-v1',
      connectorVersion: 'hubspot-crm@1.0.0',
    },
  });

  await prisma.integrationConnection.upsert({
    where: { id: IDS.integration.sendgrid },
    update: { status: 'ACTIVE', displayName: 'SendGrid Email (Demo)' },
    create: {
      id: IDS.integration.sendgrid,
      tenantId,
      vendor: 'sendgrid',
      displayName: 'SendGrid Email (Demo)',
      authType: 'API_KEY',
      secretBackend: 'GCP_SECRET_MANAGER',
      secretResourceName: `seed/gentic-demo/sendgrid/${tenantId}`,
      keyFingerprintSuffix: 'demo',
      status: 'ACTIVE',
      createdByUserId: userId,
    },
  });

  await prisma.integrationProfile.upsert({
    where: { connectionId: IDS.integration.sendgrid },
    update: { cron: '0 */6 * * *' },
    create: {
      id: IDS.integration.sendgridProfile,
      tenantId,
      connectionId: IDS.integration.sendgrid,
      cron: '0 */6 * * *',
      timeZone: 'UTC',
      profileContentHash: 'gd-demo-profile-hash-sendgrid-v1',
      connectorVersion: 'sendgrid-email@1.0.0',
    },
  });

  await prisma.integrationProfileOpConfig.upsert({
    where: {
      integration_profile_op_config_profile_op: {
        profileId: IDS.integration.profile,
        opId: 'crm.contacts.read',
      },
    },
    update: {},
    create: {
      id: 'gd-demo-int-op-read',
      tenantId,
      connectionId: IDS.integration.hubspot,
      profileId: IDS.integration.profile,
      opId: 'crm.contacts.read',
      fieldMap: { email: 'email', firstName: 'firstname' },
    },
  });

  await prisma.integrationSyncState.upsert({
    where: {
      integration_sync_state_connection_op: {
        connectionId: IDS.integration.hubspot,
        opId: 'crm.contacts.read',
      },
    },
    update: { lastSuccessAt: hoursAgo(2), cursor: JSON.stringify({ page: 3 }) },
    create: {
      id: 'gd-demo-int-sync-hubspot-read',
      tenantId,
      connectionId: IDS.integration.hubspot,
      opId: 'crm.contacts.read',
      cursor: JSON.stringify({ page: 3 }),
      lastSuccessAt: hoursAgo(2),
    },
  });

  const auditEvents = [
    { id: 'gd-demo-int-audit-1', opId: 'crm.contacts.read', outcome: 'SUCCESS' as const, latencyMs: 240 },
    { id: 'gd-demo-int-audit-2', opId: 'crm.contacts.update', outcome: 'SUCCESS' as const, latencyMs: 310 },
    { id: 'gd-demo-int-audit-3', opId: 'crm.contacts.read', outcome: 'FAILURE' as const, latencyMs: 890, errorClass: 'RATE_LIMIT' },
  ];

  for (const event of auditEvents) {
    await prisma.integrationAuditEvent.upsert({
      where: { id: event.id },
      update: {},
      create: {
        id: event.id,
        tenantId,
        connectionId: IDS.integration.hubspot,
        opId: event.opId,
        outcome: event.outcome,
        latencyMs: event.latencyMs,
        errorClass: event.errorClass ?? null,
        correlationId: `gd-demo-int-corr-${event.id}`,
      },
    });
  }
}

async function seedObservability(tenantId: string, userId: string) {
  const agentIds = Object.values(IDS.agents);
  const eventTypes = ['session_start', 'message_sent', 'lead_captured', 'widget_load'];

  for (let index = 0; index < 24; index += 1) {
    const agentId = agentIds[index % agentIds.length]!;
    const id = `gd-demo-activity-${index}`;
    await prisma.askbAgentActivityLog.upsert({
      where: { id },
      update: {},
      create: {
        id,
        tenantId,
        userId,
        agentId,
        sessionId: `gd-demo-session-${index % 6}`,
        eventType: eventTypes[index % eventTypes.length]!,
        payload: { seed: 'gentic-dashboard-demo', index },
        createdAt: hoursAgo(index * 3),
      },
    });
  }

  for (let index = 0; index < 20; index += 1) {
    const id = `gd-demo-widget-${index}`;
    await prisma.askbWidgetAnalyticsEvent.upsert({
      where: { id },
      update: {},
      create: {
        id,
        tenantId,
        userId,
        askbAgentId: agentIds[index % agentIds.length],
        sessionId: `gd-demo-widget-session-${index % 5}`,
        widgetType: 'askable-ws-embed',
        eventType: index % 4 === 0 ? 'session_start' : 'message_sent',
        timestamp: hoursAgo(index * 4),
        properties: { pageUrl: 'https://www.gentic.in', seed: 'gentic-dashboard-demo' },
      },
    });
  }

  for (let index = 0; index < 12; index += 1) {
    const id = `gd-demo-query-trace-${index}`;
    await prisma.askbKnowledgeQueryTrace.upsert({
      where: { id },
      update: {},
      create: {
        id,
        tenantId,
        userId,
        knowledgeCollectionId:
          index % 2 === 0 ? IDS.collections.genticWeb : IDS.collections.brochures,
        queryText: index % 3 === 0 ? 'What is Askable?' : 'Summarize real estate brochure',
        queryHash: `gd-demo-qhash-${index}`,
        resultCount: 3 + (index % 5),
        latencyMs: 180 + index * 12,
        degradedRead: index % 7 === 0,
        deniedRead: false,
        createdAt: hoursAgo(index * 5),
      },
    });
  }

  for (let index = 0; index < 6; index += 1) {
    const id = `gd-demo-sched-log-${index}`;
    await prisma.askbAgentSchedulerLog.upsert({
      where: { id },
      update: {},
      create: {
        id,
        tenantId,
        userId,
        agentId: IDS.agents.leadQualification,
        scheduleType: 'cron',
        status: index === 0 ? 'failed' : 'completed',
        runAt: hoursAgo(index * 8),
        payload: { seed: 'gentic-dashboard-demo' },
        createdAt: hoursAgo(index * 8),
      },
    });
  }
}

async function seedBilling(tenantId: string, userId: string) {
  await prisma.task.upsert({
    where: { id: IDS.task },
    update: { status: 'completed' },
    create: {
      id: IDS.task,
      userId,
      task: 'Gentic demo agent conversation batch',
      status: 'completed',
      node: 'Super',
      model: 'gpt-4o-mini',
      result: 'Demo billing seed',
      startTime: daysAgo(3),
      endTime: daysAgo(3),
    },
  });

  const billingRows = [
    { id: 'gd-demo-bill-1', model: 'gpt-4o-mini', cost: 120, status: 'completed' as const },
    { id: 'gd-demo-bill-2', model: 'gpt-4o', cost: 55, status: 'completed' as const },
    { id: 'gd-demo-bill-3', model: 'gemini-2.0-flash', cost: 20, status: 'completed' as const },
    { id: 'gd-demo-bill-4', model: 'gpt-4o-mini', cost: 5, status: 'failed' as const },
  ];

  for (const [index, row] of billingRows.entries()) {
    await prisma.taskBilling.upsert({
      where: { id: row.id },
      update: { cost: row.cost, status: row.status },
      create: {
        id: row.id,
        taskId: IDS.task,
        userId,
        tenantId,
        model: row.model,
        tokenInput: 800 + index * 120,
        tokenOutput: 400 + index * 80,
        tokenTotal: 1200 + index * 200,
        cost: row.cost,
        parameters: { temperature: 0.4 },
        status: row.status,
        error: row.status === 'failed' ? 'Upstream timeout (demo)' : null,
        startTime: daysAgo(index + 1),
        endTime: daysAgo(index + 1),
      },
    });
  }
}

export async function seedGenticDashboardDemo(): Promise<{ tenantId: string; userId: string }> {
  console.log('🌱 Seeding Gentic Dashboard demo fixture…');
  await verifyDatabaseConnectivity();

  const { tenantId, userId } = await logStepDuration('Demo user + tenant + roles', () =>
    seedDemoUser(),
  );
  await logStepDuration('Settings + API key', () => seedSettings(tenantId, userId));
  await logStepDuration('Knowledge collections', () => seedCollections(tenantId, userId));
  await logStepDuration('Website source bindings', () => seedWebsiteBindings(tenantId, userId));
  await logStepDuration('Document source bindings + ingest', () =>
    seedDocumentBindings(tenantId, userId),
  );
  await logStepDuration('Agents', () => seedAgents(tenantId, userId));
  await logStepDuration('Workflows + schedules', () => seedWorkflows(tenantId, userId));
  await logStepDuration('Integrations', () => seedIntegrations(tenantId, userId));
  await logStepDuration('Observability samples', () => seedObservability(tenantId, userId));
  await logStepDuration('Billing samples', () => seedBilling(tenantId, userId));
  await logStepDuration('Supabase auth signup', () => ensureSupabaseAuthUser());
  console.log(`✅ Gentic Dashboard demo ready — ${DEMO_EMAIL} / ${DEMO_PASSWORD} (tenant ${tenantId})`);
  return { tenantId, userId };
}

(async () => {
  logStep('Starting gentic-dashboard-demo seed script');
  try {
    await seedGenticDashboardDemo();
  } catch (error) {
    console.error('❌ Gentic Dashboard demo seed failed:', error);
    process.exit(1);
  } finally {
    logStep('Disconnecting Prisma client');
    await prisma.$disconnect();
  }
})();
