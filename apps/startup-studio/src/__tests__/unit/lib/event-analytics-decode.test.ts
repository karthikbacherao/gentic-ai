import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  decodeStoredJson,
  encodeJsonForStorage,
  PlaintextForbiddenError,
  resetCryptoKeyCache,
} from '@/lib/crypto';
import { eventAnalyticsCtx } from '@/lib/crypto/field-contexts';

const TEST_KEK = Buffer.alloc(32, 7).toString('base64');
const TEST_BLIND = Buffer.alloc(32, 8).toString('base64');

function enableFailClosed() {
  process.env.LAUNCHOS_DATA_ENCRYPTION = 'on';
  process.env.LAUNCHOS_DATA_ENCRYPTION_POLICY = 'fail-closed';
  process.env.LAUNCHOS_DATA_KEK = TEST_KEK;
  process.env.LAUNCHOS_DATA_KEK_VERSION = '1';
  process.env.LAUNCHOS_DATA_BLIND_INDEX_KEY = TEST_BLIND;
  delete process.env.LAUNCHOS_DATA_KEK_PRIOR;
  resetCryptoKeyCache();
}

function disableEncryption() {
  process.env.LAUNCHOS_DATA_ENCRYPTION = 'off';
  delete process.env.LAUNCHOS_DATA_KEK;
  delete process.env.LAUNCHOS_DATA_KEK_PRIOR;
  delete process.env.LAUNCHOS_DATA_BLIND_INDEX_KEY;
  resetCryptoKeyCache();
}

describe('event analytics decode (Measure funnel)', () => {
  beforeEach(() => {
    enableFailClosed();
  });

  afterEach(() => {
    disableEncryption();
  });

  it('fail-closed rejects legacy plaintext properties (would zero funnel if uncaught)', () => {
    const ctx = eventAnalyticsCtx('gentic-startup-studio', 'properties', 'sess-1');
    const legacy = { path: '/', source: 'marketing' };
    expect(() => decodeStoredJson(legacy, ctx)).toThrow(PlaintextForbiddenError);
  });

  it('dual-read override accepts legacy plaintext and still decrypts envelopes', () => {
    const ctx = eventAnalyticsCtx('gentic-startup-studio', 'properties', 'sess-pd');
    const legacy = { path: '/', source: 'marketing' };
    expect(decodeStoredJson(legacy, ctx, 'dual-read')).toEqual(legacy);

    const painted = {
      expId: 'EXP-1',
      icpId: 'ICP-01A.1',
      founderUserId: 'founder-1',
      source: 'painted_door',
    };
    const envelope = encodeJsonForStorage(painted, ctx);
    expect(typeof envelope).toBe('string');
    expect(decodeStoredJson(envelope, ctx, 'dual-read')).toEqual(painted);
  });
});

describe('funnel arm match by icpId when expId missing', () => {
  it('counts visitors via icpId', async () => {
    const { aggregatePaintedDoorFunnel } = await import(
      '@/lib/pretotyping/painted-door/funnel'
    );
    const { emptyStage63CopyDraft, emptyStage63DeployDraft } = await import(
      '@/lib/pretotyping/artifacts/painted-door-schemas'
    );
    const page = {
      ...emptyStage63CopyDraft().pages[0],
      expId: 'EXP-REAL',
      icpId: 'ICP-01A.1',
      path: '/e/ICP-01A.1',
      utmCampaign: 'exp-ICP-01A.1',
      hero: 'H',
      subhead: 'S',
      proofBullets: ['p'],
      ctaLabel: 'Join',
      waitlistFraming: 'Beta Waitlist / Concierge',
      surveyQuestions: ['a', 'b', 'c'] as [string, string, string],
      faqAeo: [{ q: 'q', a: 'a' }],
      seo: { title: 't', description: 'd' },
      approved: true,
      hypId: 'HYP-1',
    };
    const copy = { ...emptyStage63CopyDraft(), pages: [page] };
    const funnel = aggregatePaintedDoorFunnel({
      events: [
        {
          id: '1',
          tenantId: 't',
          sessionId: 's1',
          eventType: 'page_view',
          eventName: 'pretotyping_page_view',
          path: '/other',
          referrer: null,
          userAgent: null,
          properties: { icpId: 'ICP-01A.1', source: 'painted_door' },
          createdAt: new Date().toISOString(),
        },
        {
          id: '2',
          tenantId: 't',
          sessionId: 's1',
          eventType: 'email_submit',
          eventName: 'pretotyping_email_submit',
          path: '/other',
          referrer: null,
          userAgent: null,
          properties: { icpId: 'ICP-01A.1', source: 'painted_door' },
          createdAt: new Date().toISOString(),
        },
      ],
      copy,
      deploy: emptyStage63DeployDraft(),
      experiments: [],
    });
    expect(funnel.arms[0].visitors).toBe(1);
    expect(funnel.arms[0].stages.find((s) => s.event === 'email_submit')?.uniqueCount).toBe(1);
  });
});
