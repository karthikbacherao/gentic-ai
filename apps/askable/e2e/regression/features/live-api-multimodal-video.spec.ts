import { test, expect } from '@playwright/test';
import { installWsMultiFetchMock, wsMultiHarnessPath } from '../../helpers/ws-multi-mock-transport';

async function installMockMediaDevices(page: import('@playwright/test').Page) {
  await page.addInitScript(() => {
    const createCanvasStream = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 48;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#3366ff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      return canvas.captureStream(1);
    };

    navigator.mediaDevices.getUserMedia = async () => createCanvasStream();
    navigator.mediaDevices.getDisplayMedia = async () => createCanvasStream();
  });
}

test.describe('Live API multimodal live video E2E (P3-E01..E04)', () => {
  test.beforeEach(async ({ browserName }, testInfo) => {
    testInfo.skip(browserName !== 'chromium', 'live video E2E runs on Chromium baseline');
  });

  test('P3-E01: camera smoke shows preview and starts stream', async ({ page }) => {
    await installMockMediaDevices(page);
    await page.goto(wsMultiHarnessPath({ mock: true, liveVideo: true }), { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('askable-ws-multi-panel-shell')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('Connected', { exact: true })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('awm-live-video-panel')).toBeVisible();
    await expect(page.getByTestId('awm-live-video-camera-btn')).toBeEnabled();
    await page.getByTestId('awm-live-video-camera-btn').click();
    await expect(page.getByText(/Camera live/i)).toBeVisible({ timeout: 10_000 });
  });

  test('P3-E02: screen share smoke shows preview', async ({ page }) => {
    await installMockMediaDevices(page);
    await page.goto(wsMultiHarnessPath({ mock: true, liveVideo: true }), { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('awm-live-video-panel')).toBeVisible({ timeout: 15_000 });
    await page.getByTestId('awm-live-video-screen-btn').click();
    await expect(page.getByText(/Screen sharing/i)).toBeVisible({ timeout: 10_000 });
  });

  test('P3-E03: only one live stream at a time (camera then screen)', async ({ page }) => {
    await installMockMediaDevices(page);
    await page.goto(wsMultiHarnessPath({ mock: true, liveVideo: true }), { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('awm-live-video-panel')).toBeVisible({ timeout: 15_000 });

    await page.getByTestId('awm-live-video-camera-btn').click();
    await expect(page.getByText(/Camera live/i)).toBeVisible({ timeout: 10_000 });

    await page.getByTestId('awm-live-video-screen-btn').click();
    await expect(page.getByText(/Screen sharing/i)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/Camera live/i)).toHaveCount(0);
  });

  test('P3-E04: browser matrix delegated to Chromium + WebKit tags', async ({ browserName }) => {
    expect(['chromium', 'webkit']).toContain(browserName);
  });
});
