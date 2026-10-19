import { expect, test } from '@playwright/test';

test.describe('health', () => {
  test('ST-E2E-003: health endpoint is reachable from the app origin', async ({ request }) => {
    const response = await request.get('/api/health');
    expect(response.ok()).toBe(true);
    const body = await response.json();
    expect(body.status).toBe('ok');
    expect(body.product).toBe('gentic-starter');
  });
});
