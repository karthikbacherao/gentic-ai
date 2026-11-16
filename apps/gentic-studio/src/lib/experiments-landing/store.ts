import type { StoredExperimentLanding } from './types';

const landingsById = new Map<string, StoredExperimentLanding>();
const idBySlug = new Map<string, string>();

export function getLandingById(id: string): StoredExperimentLanding | undefined {
  return landingsById.get(id);
}

export function getLandingIdBySlug(slug: string): string | undefined {
  return idBySlug.get(slug);
}

export function saveLanding(record: StoredExperimentLanding): void {
  landingsById.set(record.id, record);
  idBySlug.set(record.slug, record.id);
}

export function updateLanding(
  id: string,
  patch: Partial<StoredExperimentLanding>,
): StoredExperimentLanding | undefined {
  const existing = landingsById.get(id);
  if (!existing) return undefined;
  const updated: StoredExperimentLanding = {
    ...existing,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  landingsById.set(id, updated);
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

/** Test helper — clears in-memory landings. */
export function resetExperimentLandingStore(): void {
  landingsById.clear();
  idBySlug.clear();
}