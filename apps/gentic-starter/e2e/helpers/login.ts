import { expect, type Page } from '@playwright/test';
import { starterIds, starterLoginPage } from '../../src/cms/starter';
import {
  resolveDemoTenantId,
  resolveDemoUserEmail,
  resolveDemoUserPassword,
} from '../../src/lib/constants';

export async function loginAsDemo(page: Page) {
  await page.goto('/login');
  await expect(page.locator(`#${starterIds.login.page}`)).toBeVisible();
  await page.locator('#starter-login-form input[name="tenantId"]').fill(resolveDemoTenantId());
  await page.locator('#starter-login-form input[name="email"]').fill(resolveDemoUserEmail());
  await page.locator('#starter-login-form input[name="password"]').fill(resolveDemoUserPassword());
  await page.locator(`#${starterIds.login.submit}`).click();
  await page.waitForURL((url) => url.pathname.startsWith('/app') || !url.pathname.startsWith('/login'));
  await expect(page.locator(`#${starterIds.overview.page}`)).toBeVisible();
  await expect(page.getByRole('heading', { name: starterLoginPage.title })).toHaveCount(0);
}
