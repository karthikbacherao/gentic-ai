import { expect, test } from '@playwright/test';
import { starterIds, starterSettingsPage } from '../src/cms/starter';
import { loginAsDemo } from './helpers/login';

test.describe('theming', () => {
  test('ST-E2E-004: settings can switch among theme styles including shadcn', async ({ page }) => {
    await loginAsDemo(page);
    await page.goto('/settings');
    await expect(page).toHaveURL(/\/settings/);
    await expect(page.locator(`#${starterIds.settings.page}`)).toBeVisible();
    await expect(page.getByRole('heading', { name: starterSettingsPage.title })).toBeVisible();

    const themeSelect = page.locator(`#${starterIds.settings.themeSelect}`);
    await expect(themeSelect).toBeVisible();

    for (const option of ['Modern', 'Classic', 'Grayscale', 'Shadcn', 'Dashboard'] as const) {
      await themeSelect.click();
      await page.getByRole('option', { name: option }).click();
      const themeId = option.toLowerCase();
      await expect(page.locator(`[data-gentic-theme="${themeId}"]`)).toBeVisible();
    }
  });

  test('ST-E2E-005: settings can switch to the dedicated dark theme', async ({ page }) => {
    await loginAsDemo(page);
    await page.goto('/settings');

    const colorSchemeSelect = page.locator(`#${starterIds.settings.colorSchemeSelect}`);
    await expect(colorSchemeSelect).toBeVisible();

    await colorSchemeSelect.click();
    await page.getByRole('option', { name: 'Dark' }).click();
    await expect(page.locator('[data-gentic-color-mode="dark"]')).toBeVisible();

    await colorSchemeSelect.click();
    await page.getByRole('option', { name: 'Light' }).click();
    await expect(page.locator('[data-gentic-color-mode="light"]')).toBeVisible();
  });
});
