import { beforeEach, describe, expect, it } from 'vitest';
import {
  cachedWebsiteCollection,
  hasWebsiteOnboarding,
  markWebsiteOnboarding,
  mergeWebsiteCollection,
  readWebsiteOnboarding,
} from '@/lib/admin/onboarding-state';

describe('onboarding-state', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('persists and reads website onboarding per tenant', () => {
    markWebsiteOnboarding({
      tenantId: 'askable-abc',
      collectionId: 'col-1',
      siteRootUrl: 'https://example.com',
      domain: 'example.com',
    });

    expect(hasWebsiteOnboarding('askable-abc')).toBe(true);
    expect(readWebsiteOnboarding('askable-abc')?.collectionId).toBe('col-1');
    expect(hasWebsiteOnboarding('askable-other')).toBe(false);
  });

  it('merges cached website collection when API list is empty', () => {
    markWebsiteOnboarding({
      tenantId: 'askable-abc',
      collectionId: 'col-1',
      siteRootUrl: 'https://example.com',
      domain: 'example.com',
    });

    const merged = mergeWebsiteCollection('askable-abc', []);
    expect(merged).toHaveLength(1);
    expect(merged[0]?.name).toBe('Website Sources');
    expect(cachedWebsiteCollection('askable-abc')?.id).toBe('col-1');
  });
});
