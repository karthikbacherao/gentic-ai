import { describe, expect, it } from 'vitest';
import { GET } from '@/app/api/health/route';
import { APP_VERSION, STARTER_APP_PRODUCT } from '@/lib/constants';

describe('GET /api/health', () => {
  it('returns ok with product and version', async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.status).toBe('ok');
    expect(body.product).toBe(STARTER_APP_PRODUCT);
    expect(body.version).toBe(APP_VERSION);
    expect(body.dbMode).toBe('memory');
    expect(typeof body.timestamp).toBe('string');
  });
});
