/**
 * Feature flag for dashboard playground ws-multi embed (Phase 4).
 */

import { genticPlaygroundPage } from '@/cms/gentic-dashboard';

export function isPlaygroundWsMultiEnabled(): boolean {
  if (process.env.GENTIC_PLAYGROUND_WS_MULTI === 'true') {
    return true;
  }
  if (process.env.NEXT_PUBLIC_GENTIC_PLAYGROUND_WS_MULTI === 'true') {
    return true;
  }
  return genticPlaygroundPage.wsMultiEnabled === true;
}

export const playgroundWsMultiSessionEndpoint = '/api/gentic/admin/playground/ws-session';
