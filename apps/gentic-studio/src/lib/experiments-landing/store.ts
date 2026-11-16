import { Prisma, PrismaClient } from '@/generated/prisma';
import { getDbMode, resolvePrismaDatabaseUrl } from '@/lib/db/config';
import type {
  CreateExperimentLandingRequest,
  ExperimentLandingStatus,
  StoredExperimentLanding,
} from './types';

const landingsById = new Map<string, StoredExperimentLanding>();
const idBySlug = new Map<string, string>();

let prisma: PrismaClient | undefined;

function shouldUsePrismaDb(): boolean {
  return getDbMode() === 'prisma';
}

function getPrisma(): PrismaClient {
  if (!prisma) {
    const url = resolvePrismaDatabaseUrl();
    if (!url) {
      throw new Error('DATABASE_URL is required for durable experiment landing store');
    }
    prisma = new PrismaClient({
      datasources: { db: { url } },
    });
  }
  return prisma;
}

function asJsonObject(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

function fromRow(row: {
  id: string;
  tenantId: string;
  founderUserId: string;
  slug: string;
  title: string;
  status: string;
  appUrl: string | null;
  repoUrl: string | null;
  vercelProjectId: string | null;
  agentId: string | null;
  runId: string | null;
  errorMessage: string | null;
  buildComplete: boolean;
  armsJson: Prisma.JsonValue;
  briefJson: Prisma.JsonValue;
  scaffoldSummary: Prisma.JsonValue | null;
  lastPromptPreview: string | null;
  createdAt: Date;
  updatedAt: Date;
}): StoredExperimentLanding {
  return {
    id: row.id,
    status: row.status as ExperimentLandingStatus,
    appUrl: row.appUrl || undefined,
    repoUrl: row.repoUrl || undefined,
    vercelProjectId: row.vercelProjectId || undefined,
    agentId: row.agentId || undefined,
    runId: row.runId || undefined,
    errorMessage: row.errorMessage || undefined,
    arms: (Array.isArray(row.armsJson) ? row.armsJson : []) as StoredExperimentLanding['arms'],
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    slug: row.slug,
    title: row.title,
    tenantId: row.tenantId,
    founderUserId: row.founderUserId,
    brief: row.briefJson as CreateExperimentLandingRequest,
    buildComplete: row.buildComplete,
    scaffoldSummary: (row.scaffoldSummary as StoredExperimentLanding['scaffoldSummary']) || undefined,
    lastPromptPreview: row.lastPromptPreview || undefined,
  };
}

function cachePut(record: StoredExperimentLanding): void {
  landingsById.set(record.id, record);
  idBySlug.set(record.slug, record.id);
}

export async function getLandingById(id: string): Promise<StoredExperimentLanding | undefined> {
  const cached = landingsById.get(id);
  if (cached) return cached;

  if (!shouldUsePrismaDb()) return undefined;

  const row = await getPrisma().studioExperimentLanding.findUnique({ where: { id } });
  if (!row) return undefined;
  const record = fromRow(row);
  cachePut(record);
  return record;
}

export async function getLandingIdBySlug(slug: string): Promise<string | undefined> {
  const cached = idBySlug.get(slug);
  if (cached) return cached;

  if (!shouldUsePrismaDb()) return undefined;

  const row = await getPrisma().studioExperimentLanding.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (!row) return undefined;
  idBySlug.set(slug, row.id);
  return row.id;
}

export async function saveLanding(record: StoredExperimentLanding): Promise<void> {
  cachePut(record);

  if (!shouldUsePrismaDb()) return;

  await getPrisma().studioExperimentLanding.upsert({
    where: { id: record.id },
    create: {
      id: record.id,
      tenantId: record.tenantId,
      founderUserId: record.founderUserId,
      slug: record.slug,
      title: record.title,
      status: record.status,
      appUrl: record.appUrl || null,
      repoUrl: record.repoUrl || null,
      vercelProjectId: record.vercelProjectId || null,
      agentId: record.agentId || null,
      runId: record.runId || null,
      errorMessage: record.errorMessage || null,
      buildComplete: Boolean(record.buildComplete),
      armsJson: asJsonObject(record.arms),
      briefJson: asJsonObject(record.brief),
      scaffoldSummary: record.scaffoldSummary
        ? asJsonObject(record.scaffoldSummary)
        : Prisma.JsonNull,
      lastPromptPreview: record.lastPromptPreview || null,
      createdAt: new Date(record.createdAt),
      updatedAt: new Date(record.updatedAt),
    },
    update: {
      tenantId: record.tenantId,
      founderUserId: record.founderUserId,
      slug: record.slug,
      title: record.title,
      status: record.status,
      appUrl: record.appUrl || null,
      repoUrl: record.repoUrl || null,
      vercelProjectId: record.vercelProjectId || null,
      agentId: record.agentId || null,
      runId: record.runId || null,
      errorMessage: record.errorMessage || null,
      buildComplete: Boolean(record.buildComplete),
      armsJson: asJsonObject(record.arms),
      briefJson: asJsonObject(record.brief),
      scaffoldSummary: record.scaffoldSummary
        ? asJsonObject(record.scaffoldSummary)
        : Prisma.JsonNull,
      lastPromptPreview: record.lastPromptPreview || null,
      updatedAt: new Date(record.updatedAt),
    },
  });
}

export async function updateLanding(
  id: string,
  patch: Partial<StoredExperimentLanding>,
): Promise<StoredExperimentLanding | undefined> {
  const existing = await getLandingById(id);
  if (!existing) return undefined;
  const updated: StoredExperimentLanding = {
    ...existing,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  await saveLanding(updated);
  return updated;
}

export function toPublicResource(record: StoredExperimentLanding) {
  const {
    slug: _slug,
    title: _title,
    tenantId: _tenantId,
    founderUserId: _founderUserId,
    brief: _brief,
    buildComplete: _buildComplete,
    scaffoldSummary: _scaffoldSummary,
    lastPromptPreview: _lastPromptPreview,
    ...resource
  } = record;
  return resource;
}

/** Test helper — clears in-memory landings (does not wipe Postgres). */
export function resetExperimentLandingStore(): void {
  landingsById.clear();
  idBySlug.clear();
}
