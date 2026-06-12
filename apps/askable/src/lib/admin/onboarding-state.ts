/** Client-side onboarding hints so wizard/collection UIs stay correct across navigations. */

const WEBSITE_ONBOARDING_KEY = 'askable-onboarding-website';

export type WebsiteOnboardingRecord = {
  tenantId: string;
  collectionId: string;
  siteRootUrl: string;
  domain: string;
  addedAt: string;
};

export type CachedWebsiteCollection = {
  id: string;
  key: string;
  name: string;
  isDefault: boolean;
};

function readRaw(): WebsiteOnboardingRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(WEBSITE_ONBOARDING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WebsiteOnboardingRecord;
    if (!parsed?.tenantId || !parsed?.collectionId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function readWebsiteOnboarding(tenantId?: string): WebsiteOnboardingRecord | null {
  const record = readRaw();
  if (!record) return null;
  if (tenantId && record.tenantId !== tenantId) return null;
  return record;
}

export function markWebsiteOnboarding(input: {
  tenantId: string;
  collectionId: string;
  siteRootUrl: string;
  domain: string;
}): void {
  if (typeof window === 'undefined') return;
  const record: WebsiteOnboardingRecord = {
    tenantId: input.tenantId,
    collectionId: input.collectionId,
    siteRootUrl: input.siteRootUrl,
    domain: input.domain,
    addedAt: new Date().toISOString(),
  };
  localStorage.setItem(WEBSITE_ONBOARDING_KEY, JSON.stringify(record));
}

export function cachedWebsiteCollection(tenantId: string): CachedWebsiteCollection | null {
  const record = readWebsiteOnboarding(tenantId);
  if (!record) return null;
  return {
    id: record.collectionId,
    key: 'website',
    name: 'Website Sources',
    isDefault: true,
  };
}

export function mergeWebsiteCollection<
  T extends { id: string; key?: string; name: string; isDefault?: boolean },
>(tenantId: string, collections: T[]): T[] {
  const cached = cachedWebsiteCollection(tenantId);
  if (!cached) return collections;
  if (collections.some((c) => c.id === cached.id || c.key === 'website')) {
    return collections;
  }
  return [cached as T, ...collections];
}

export function hasWebsiteOnboarding(tenantId: string): boolean {
  return readWebsiteOnboarding(tenantId) != null;
}
