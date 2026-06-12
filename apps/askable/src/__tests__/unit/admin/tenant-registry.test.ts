import { describe, expect, it } from 'vitest';
import {
  domainFromSiteUrl,
  isAskableTenantId,
  mintAskableTenantId,
  personalDefaultTenantId,
  tenantDisplayLabel,
  tenantDisplaySubtitle,
} from '@/lib/admin/tenant-registry';
import { askableTenantWorkspace } from '@/cms/askable-dashboard';

describe('tenant-registry', () => {
  it('uses askable-* ids only', () => {
    const userId = 'cmq80zgdp0000s60dq6ixbk6q';
    expect(personalDefaultTenantId(userId)).toBe(`askable-${userId}`);
    expect(isAskableTenantId(personalDefaultTenantId(userId))).toBe(true);
    expect(isAskableTenantId('www.gentic.in')).toBe(false);

    const minted = mintAskableTenantId();
    expect(minted.startsWith('askable-')).toBe(true);
    expect(minted).not.toBe(personalDefaultTenantId(userId));
  });

  it('parses domain from site url', () => {
    expect(domainFromSiteUrl('https://www.gentic.in/path')).toBe('www.gentic.in');
  });

  it('shows default label before domain and domain after link', () => {
    const before = {
      tenantId: 'askable-user',
      ownerUserId: 'user',
      label: askableTenantWorkspace.defaultLabel,
      domain: null,
      siteRootUrl: null,
    };
    expect(tenantDisplayLabel(before)).toBe('My Website');
    expect(tenantDisplaySubtitle(before, 0)).toBe(askableTenantWorkspace.addWebsiteHint);

    const after = {
      ...before,
      domain: 'www.gentic.in',
      label: 'www.gentic.in',
      siteRootUrl: 'https://www.gentic.in',
    };
    expect(tenantDisplayLabel(after)).toBe('www.gentic.in');
    expect(tenantDisplaySubtitle(after, 2)).toBe(askableTenantWorkspace.workspaceSubtitle);
  });
});
