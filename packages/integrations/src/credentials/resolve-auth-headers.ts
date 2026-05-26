/**
 * Vendor-specific Authorization headers from stored connection plaintext (H15+).
 */

const BEARER_PREFIX = `Bearer `;

export type SalesforceSecretShape = {
  accessToken: string;
  instanceUrl?: string;
};

/**
 * Parses Salesforce connection secret JSON or plain access token.
 */
export function parseSalesforceSecret(
  plaintext: string,
): SalesforceSecretShape {

  const trimmed = plaintext.trim();
  try {
    const parsed = JSON.parse(trimmed) as {
      accessToken?: string;
      instanceUrl?: string;
    };
    const accessToken = parsed.accessToken?.trim();
    if (accessToken) {
      return {
        accessToken,
        instanceUrl: parsed.instanceUrl?.replace(/\/$/, ``),
      };
    }
  } catch {
    /* plain token */
  }
  return { accessToken: trimmed };

}

/**
 * Maps stored secret plaintext to outbound Authorization headers per vendor.
 */
export function resolveIntegrationAuthHeaders(
  vendor: string,
  plaintext: string,
): Record<string, string> {

  if (vendor === `salesforce`) {
    const { accessToken } = parseSalesforceSecret(plaintext);
    return { Authorization: `${BEARER_PREFIX}${accessToken}` };
  }

  return { Authorization: `${BEARER_PREFIX}${plaintext.trim()}` };

}
