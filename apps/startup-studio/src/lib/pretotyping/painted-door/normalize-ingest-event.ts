/**
 * Normalize painted-door client payloads (armPath/utmCampaign aliases, anonId fallback).
 */
export function normalizeIngestEventBody(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') return raw;
  const body = raw as Record<string, unknown>;
  const path =
    (typeof body.path === 'string' && body.path) ||
    (typeof body.armPath === 'string' && body.armPath) ||
    undefined;
  const utmCampaign =
    typeof body.utmCampaign === 'string' ? body.utmCampaign : undefined;
  const existingUtm =
    body.utm && typeof body.utm === 'object'
      ? (body.utm as Record<string, unknown>)
      : {};
  const anonId =
    (typeof body.anonId === 'string' && body.anonId.trim()) ||
    `anon_fallback_${Date.now()}`;

  return {
    ...body,
    anonId,
    ...(path ? { path } : {}),
    utm: {
      ...existingUtm,
      ...(utmCampaign && !existingUtm.campaign ? { campaign: utmCampaign } : {}),
    },
  };
}
