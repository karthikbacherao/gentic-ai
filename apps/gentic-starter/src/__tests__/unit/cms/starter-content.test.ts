import { describe, expect, it } from 'vitest';
import { starterIds, starterNav, starterOverviewPage } from '@/cms/starter';

describe('starter CMS', () => {
  it('exposes overview, items, and settings nav', () => {
    const paths = starterNav.sections[0]?.items.map((item) => item.path);
    expect(paths).toEqual(['/app', '/items', '/settings']);
  });

  it('keeps stable ids for e2e', () => {
    expect(starterIds.overview.page).toBe('starter-overview');
    expect(starterIds.items.form).toBe('starter-items-form');
    expect(starterIds.items.submit).toBe('starter-item-submit');
    expect(starterIds.settings.themeSelect).toBe('starter-theme-select');
    expect(starterIds.login.form).toBe('starter-login-form');
    expect(starterIds.shell.logout).toBe('starter-logout');
    expect(starterIds.marketing.appBar).toBe('starter-marketing-appbar');
    expect(starterIds.marketing.footer).toBe('starter-marketing-footer');
  });

  it('includes guided overview steps', () => {
    expect(starterOverviewPage.steps).toHaveLength(3);
  });
});
