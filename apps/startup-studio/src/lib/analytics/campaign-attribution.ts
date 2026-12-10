/**
 * Capture Google Ads / UTM campaign params for LaunchOS waitlist + analytics.
 * Askable relies on Google cookies alone; LaunchOS also persists first-party attribution.
 */

export const CAMPAIGN_ATTRIBUTION_STORAGE_KEY = 'launchos_campaign_attribution' as const;

export const CAMPAIGN_PARAM_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'utm_icp',
  'gclid',
  'gbraid',
  'wbraid',
] as const;

export type CampaignParamKey = (typeof CAMPAIGN_PARAM_KEYS)[number];
export type CampaignAttribution = Partial<Record<CampaignParamKey, string>>;

export function readCampaignParamsFromSearch(
  search: string | URLSearchParams | null | undefined,
): CampaignAttribution {
  const params =
    typeof search === 'string'
      ? new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
      : search instanceof URLSearchParams
        ? search
        : null;

  if (!params) return {};

  const out: CampaignAttribution = {};
  for (const key of CAMPAIGN_PARAM_KEYS) {
    const value = params.get(key)?.trim();
    if (value) out[key] = value;
  }
  return out;
}

export function mergeCampaignAttribution(
  existing: CampaignAttribution | null | undefined,
  incoming: CampaignAttribution,
): CampaignAttribution {
  return { ...(existing ?? {}), ...incoming };
}

export function captureCampaignAttributionFromLocation(): CampaignAttribution {
  if (typeof window === 'undefined') return {};

  const incoming = readCampaignParamsFromSearch(window.location.search);
  if (!Object.keys(incoming).length) {
    return getStoredCampaignAttribution();
  }

  const merged = mergeCampaignAttribution(getStoredCampaignAttribution(), incoming);
  try {
    window.sessionStorage.setItem(CAMPAIGN_ATTRIBUTION_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // Ignore quota / private mode failures.
  }
  return merged;
}

export function getStoredCampaignAttribution(): CampaignAttribution {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(CAMPAIGN_ATTRIBUTION_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as CampaignAttribution;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

/** Flatten attribution for waitlist metadata / first-party events. */
export function campaignAttributionAsMetadata(
  attribution: CampaignAttribution = getStoredCampaignAttribution(),
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of CAMPAIGN_PARAM_KEYS) {
    const value = attribution[key];
    if (value) out[key] = value;
  }
  return out;
}
