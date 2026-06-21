/**
 * E2E Critical Path Regression Test: Widget Load → WebSocket Connection
 *
 * Test ID: REG-CRIT-002
 * See: docs/v0.1/regression-test-plan-v0.1.md
 *
 * Homepage v2 uses embedded AskableDemo ("Talk to Askable"), not the floating embed widget.
 */

import { test, expect } from '@playwright/test';

test.describe('REG-CRIT-002: Widget Load → WebSocket Connection → Session Creation', () => {
  test.beforeEach(({ browserName }, testInfo) => {
    testInfo.skip(browserName !== 'chromium', 'Voice session requires Chromium + microphone');
  });

  test('should load widget and establish connection', async ({ page, context }) => {
    test.setTimeout(120_000);
    await context.grantPermissions(['microphone']);

    let widgetWebSocketUrl: string | null = null;
    page.on('websocket', (ws) => {
      widgetWebSocketUrl = ws.url();
    });

    const wsSessionPromise = page.waitForResponse(
      (res) => res.url().includes('/api/playground/ws-session') && res.request().method() === 'POST',
      { timeout: 90_000 },
    );

    await page.goto('/');
    await expect(page.locator('h1').first()).toBeVisible({ timeout: 15_000 });

    const talkButton = page.getByRole('button', { name: /Talk to Askable/i });
    await expect(talkButton).toBeVisible({ timeout: 15_000 });
    await talkButton.click();

    const wsSessionResponse = await wsSessionPromise;
    expect(wsSessionResponse.ok(), `ws-session failed (${wsSessionResponse.status()})`).toBe(true);

    const sessionBody = (await wsSessionResponse.json()) as { wsUrl?: string; sessionId?: string };
    expect(sessionBody.wsUrl, 'ws-session should return wsUrl').toBeTruthy();
    expect(sessionBody.sessionId, 'ws-session should return sessionId').toBeTruthy();
    expect(sessionBody.wsUrl!).toMatch(/\/api\/voice\/ws|\/ws/i);

    await expect(
      page.getByText(/Listening:|Thinking:|Agent speaking:/i).first(),
    ).toBeVisible({ timeout: 90_000 });

    if (widgetWebSocketUrl) {
      expect(widgetWebSocketUrl).toMatch(/\/ws|websocket/i);
    }
  });
});
