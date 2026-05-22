/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * @module integrations/adapters/connection-secret
 */

import type { IntegrationRunContext } from '../runner/contracts.js';

/**
 * Returns stored connection plaintext from the runner credentials closure.
 */
export async function readConnectionSecretPlaintext(
  ctx: IntegrationRunContext,
): Promise<string> {

  const headers = await ctx.credentials.getAuthHeaders();
  const auth =
    headers.Authorization ?? headers.authorization ?? ``;
  const match = auth.match(/^Bearer\s+(.+)$/is);
  return match?.[1]?.trim() ?? ``;

}

/**
 * Parses JSON-shaped secrets (SMTP, LeadSquared keys, Google SA, etc.).
 */
export function parseJsonConnectionSecret<T extends object>(
  plaintext: string,
): T | null {

  const trimmed = plaintext.trim();
  if (!trimmed.startsWith(`{`)) {
    return null;
  }
  try {
    const parsed = JSON.parse(trimmed) as T;
    if (!parsed || typeof parsed !== `object`) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }

}
