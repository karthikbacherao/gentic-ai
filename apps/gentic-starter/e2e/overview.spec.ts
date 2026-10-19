import { expect, test } from '@playwright/test';
import { starterIds, starterLoginPage, starterOverviewPage } from '../src/cms/starter';
import { loginAsDemo } from './helpers/login';

test.describe('overview', () => {
  test('ST-E2E-001: renders overview copy and health card after login', async ({ page }) => {
    await loginAsDemo(page);
    await expect(page.locator(`#${starterIds.overview.page}`)).toBeVisible();
    await expect(page.getByRole('heading', { name: starterOverviewPage.title })).toBeVisible();
    await expect(page.locator(`#${starterIds.overview.healthStatus}`)).toBeVisible();
    await expect(page.locator(`#${starterIds.overview.healthStatus}`)).toContainText(/Healthy|Checking health/i);
  });

  test('ST-E2E-005: unauthenticated visitors are sent to login and can sign in', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator(`#${starterIds.login.page}`)).toBeVisible();
    await expect(page.getByRole('heading', { name: starterLoginPage.title })).toBeVisible();
    await loginAsDemo(page);
  });
});
