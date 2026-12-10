import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CAMPAIGN_ATTRIBUTION_STORAGE_KEY,
  captureCampaignAttributionFromLocation,
  campaignAttributionAsMetadata,
  getStoredCampaignAttribution,
  mergeCampaignAttribution,
  readCampaignParamsFromSearch,
} from '@/lib/analytics/campaign-attribution';

describe('campaign-attribution', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('reads Google Ads + UTM params from a query string', () => {
    expect(
      readCampaignParamsFromSearch(
        '?utm_source=google&utm_medium=cpc&utm_campaign=launchos_test&utm_icp=tech_founder&gclid=abc123&ignored=1',
      ),
    ).toEqual({
      utm_source: 'google',
      utm_medium: 'cpc',
      utm_campaign: 'launchos_test',
      utm_icp: 'tech_founder',
      gclid: 'abc123',
    });
  });

  it('merges incoming params over stored attribution without dropping older keys', () => {
    expect(
      mergeCampaignAttribution(
        { utm_source: 'google', gclid: 'old' },
        { gclid: 'new', utm_campaign: 'wave2' },
      ),
    ).toEqual({
      utm_source: 'google',
      gclid: 'new',
      utm_campaign: 'wave2',
    });
  });

  it('persists attribution from location.search into sessionStorage', () => {
    vi.spyOn(window, 'location', 'get').mockReturnValue({
      ...window.location,
      search: '?utm_source=google&utm_medium=cpc&gclid=click-1&utm_icp=program_head',
    } as Location);

    const captured = captureCampaignAttributionFromLocation();
    expect(captured).toMatchObject({
      utm_source: 'google',
      utm_medium: 'cpc',
      gclid: 'click-1',
      utm_icp: 'program_head',
    });
    expect(getStoredCampaignAttribution()).toEqual(captured);
    expect(JSON.parse(sessionStorage.getItem(CAMPAIGN_ATTRIBUTION_STORAGE_KEY) || '{}')).toEqual(
      captured,
    );
  });

  it('returns stored attribution when the URL has no campaign params', () => {
    sessionStorage.setItem(
      CAMPAIGN_ATTRIBUTION_STORAGE_KEY,
      JSON.stringify({ gclid: 'kept', utm_campaign: 'prior' }),
    );
    vi.spyOn(window, 'location', 'get').mockReturnValue({
      ...window.location,
      search: '',
    } as Location);

    expect(captureCampaignAttributionFromLocation()).toEqual({
      gclid: 'kept',
      utm_campaign: 'prior',
    });
  });

  it('flattens attribution for waitlist metadata', () => {
    expect(
      campaignAttributionAsMetadata({
        utm_source: 'google',
        gclid: 'abc',
        utm_term: undefined,
      }),
    ).toEqual({
      utm_source: 'google',
      gclid: 'abc',
    });
  });
});
