import { describe, expect, it } from 'vitest';
import { pretotypingEventSchema } from '@/lib/pretotyping/artifacts/painted-door-schemas';
import { normalizeIngestEventBody } from '@/lib/pretotyping/painted-door/normalize-ingest-event';

describe('normalizeIngestEventBody', () => {
  it('maps armPath/utmCampaign aliases and fills anonId', () => {
    const normalized = normalizeIngestEventBody({
      event: 'page_view',
      expId: 'EXP-1',
      icpId: 'ICP-1',
      hypId: 'HYP-1',
      armPath: '/e/ICP-1',
      utmCampaign: 'exp-ICP-1',
    });
    const parsed = pretotypingEventSchema.safeParse(normalized);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data.path).toBe('/e/ICP-1');
    expect(parsed.data.utm?.campaign).toBe('exp-ICP-1');
    expect(parsed.data.anonId.length).toBeGreaterThan(0);
  });

  it('keeps explicit path/anonId/utm', () => {
    const normalized = normalizeIngestEventBody({
      event: 'email_submit',
      expId: 'EXP-1',
      icpId: 'ICP-1',
      hypId: 'HYP-1',
      anonId: 'anon-fixed',
      path: '/e/ICP-1',
      utm: { campaign: 'from-utm' },
      utmCampaign: 'ignored-when-utm-set',
      email: 'a@b.com',
    });
    const parsed = pretotypingEventSchema.safeParse(normalized);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data.anonId).toBe('anon-fixed');
    expect(parsed.data.utm?.campaign).toBe('from-utm');
    expect(parsed.data.email).toBe('a@b.com');
  });
});
