import { describe, expect, it } from 'vitest';
import { GET } from '@/app/api/health/route';

describe('health API integration (ST-IT-HEALTH)', () => {
  it('ST-IT-HEALTH-001: reports a healthy starter process', async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.status).toBe('ok');
    expect(body.product).toBe('gentic-starter');
    expect(body.dbMode).toBe('memory');
  });
});
