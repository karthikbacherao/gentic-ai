import { expect, test } from '@playwright/test';
import { starterIds, starterItemsPage } from '../src/cms/starter';
import { loginAsDemo } from './helpers/login';

test.describe('items', () => {
  test('ST-E2E-002: creates an item and shows it in the table', async ({ page }) => {
    await loginAsDemo(page);
    await page.goto('/items');
    await expect(page.locator(`#${starterIds.items.page}`)).toBeVisible();
    await expect(page.getByRole('heading', { name: starterItemsPage.title })).toBeVisible();

    const title = `Cloud agent item ${Date.now()}`;
    await page.locator(`#${starterIds.items.title}`).fill(title);
    await page.locator(`#${starterIds.items.submit}`).click();

    await expect(page.locator(`#${starterIds.items.table}`)).toBeVisible();
    await expect(page.getByRole('cell', { name: title })).toBeVisible();
  });
});
