import { test, expect } from '@playwright/test';

test.describe('Gentic login', () => {
  test('renders auth form with stable field ids', async ({ page }) => {
    await page.goto('/login');

    await expect(page.locator('#gentic-auth-form')).toBeVisible();
    await expect(page.locator('#gentic-login-email')).toBeVisible();
    await expect(page.locator('#gentic-login-password')).toBeVisible();
    await expect(page.locator('#gentic-auth-submit')).toBeVisible();
    await expect(page.getByRole('heading', { name: /sign in/i })).toBeVisible();
  });

  test('shows error alert on invalid credentials', async ({ page }) => {
    await page.goto('/login');

    await page.locator('#gentic-login-email').fill('invalid@example.com');
    await page.locator('#gentic-login-password').fill('not-a-real-password');
    await page.locator('#gentic-auth-submit').click();

    await expect(page.locator('#gentic-auth-error')).toBeVisible({ timeout: 15_000 });
  });
});
