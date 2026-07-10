import { test, expect } from '@playwright/test';
import {
  DASHBOARD_E2E_AGENT_A,
  DASHBOARD_E2E_AGENT_B,
  installDashboardPlaygroundMocks,
  trackPlaygroundChatRoute,
} from './helpers/dashboard-playground-mocks';

test.describe('Dashboard playground multimodal E2E (P4-E01..E04)', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(async ({ browserName }, testInfo) => {
    testInfo.skip(browserName !== 'chromium', 'dashboard playground E2E runs on Chromium baseline');
  });

  test('P4-E01: select agent and send text in ws-multi preview', async ({ page }) => {
    await installDashboardPlaygroundMocks(page, { replyToText: true });
    await page.goto('/playground', { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: 'Playground' }).first()).toBeVisible({
      timeout: 25_000,
    });

    const agentSelect = page
      .getByRole('combobox')
      .filter({ hasText: DASHBOARD_E2E_AGENT_A.name });
    await expect(agentSelect).toBeVisible({ timeout: 15_000 });
    await agentSelect.click();
    await page.getByRole('option', { name: new RegExp(DASHBOARD_E2E_AGENT_B.name) }).click();

    await expect(page.getByTestId('askable-ws-multi-panel-shell')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('Connected', { exact: true })).toBeVisible({ timeout: 15_000 });

    await page.getByRole('textbox', { name: 'Message input' }).fill('hello from dashboard');
    await page.getByRole('button', { name: 'Send message' }).click();

    await expect(page.getByText('E2E reply: hello from dashboard')).toBeVisible({ timeout: 15_000 });
  });

  test('P4-E02: attachment upload shows chip in composer', async ({ page }) => {
    await installDashboardPlaygroundMocks(page, { acceptAttachments: true, replyToText: false });
    await page.goto(`/playground?agentId=${encodeURIComponent(DASHBOARD_E2E_AGENT_A.id)}`, {
      waitUntil: 'domcontentloaded',
    });

    await expect(page.getByTestId('askable-ws-multi-panel-shell')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('Connected', { exact: true })).toBeVisible({ timeout: 15_000 });

    const attachButton = page.getByRole('button', { name: 'Attach file' });
    await expect(attachButton).toBeEnabled();
    const fileChooserPromise = page.waitForEvent('filechooser');
    await attachButton.click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles({
      name: 'e2e-dashboard-image.png',
      mimeType: 'image/png',
      buffer: Buffer.from('e2e-dashboard-image-bytes'),
    });

    await expect(page.getByTestId('awm-attachment-chips')).toContainText('e2e-dashboard-image.png', {
      timeout: 10_000,
    });
  });

  test('P4-E03: workflow status strip is visible from ws frames', async ({ page }) => {
    await installDashboardPlaygroundMocks(page, {
      emitWorkflowStatus: true,
      replyToText: false,
      agents: [DASHBOARD_E2E_AGENT_A],
    });
    await page.goto(`/playground?agentId=${encodeURIComponent(DASHBOARD_E2E_AGENT_A.id)}`, {
      waitUntil: 'domcontentloaded',
    });

    await expect(page.getByTestId('askable-ws-multi-panel-shell')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('awm-workflow-strip')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/wf_e2e_123/i)).toBeVisible();
  });

  test('P4-E04: REST playground chat route is not used', async ({ page }) => {
    const chatTracker = trackPlaygroundChatRoute(page);
    await installDashboardPlaygroundMocks(page, { agents: [DASHBOARD_E2E_AGENT_A] });
    await page.goto(`/playground?agentId=${encodeURIComponent(DASHBOARD_E2E_AGENT_A.id)}`, {
      waitUntil: 'domcontentloaded',
    });

    await expect(page.getByTestId('askable-ws-multi-panel-shell')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('Connected', { exact: true })).toBeVisible({ timeout: 15_000 });

    await page.getByRole('textbox', { name: 'Message input' }).fill('no rest chat');
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.getByText('E2E reply: no rest chat')).toBeVisible({ timeout: 15_000 });
    expect(chatTracker.wasCalled()).toBe(false);
  });
});
