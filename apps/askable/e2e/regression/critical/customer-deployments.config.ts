/**
 * Customer deployment configuration for regression tests.
 *
 * Live customer URLs and site IDs come from env so public clones
 * do not hardcode production customer sites.
 *
 * ASKABLE_CUSTOMER_DEPLOYMENTS — JSON array of deployments:
 *   [{"url":"https://example.com","name":"Example",
 *     "description":"Demo site","siteId":"optional"}]
 *
 * ASKABLE_CUSTOMER_E2E_URLS — comma-separated URLs, used when the
 * JSON env var is unset.
 */

import * as dotenv from 'dotenv';
import * as path from 'path';

export interface CustomerDeployment {
  url: string;
  description: string;
  siteId?: string;
  name?: string;
  /**
   * If true, do not fail the test when connection fails due to
   * recording unsupported (e.g. NotSupportedError in iframe).
   */
  skipIfRecordingUnsupported?: boolean;
}

function loadAskableEnv(): void {
  const roots = [
    process.cwd(),
    path.resolve(process.cwd(), 'apps/askable'),
  ];

  for (const root of roots) {
    dotenv.config({
      path: path.join(root, '.env.development'),
    });
    dotenv.config({
      path: path.join(root, '.env'),
    });
  }
}

function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === 'http:' ||
      parsed.protocol === 'https:'
    );
  } catch {
    return false;
  }
}

function optionalString(
  value: unknown,
): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }
  return trimmed;
}

function parseDeployment(
  raw: unknown,
  index: number,
): CustomerDeployment {
  if (!raw || typeof raw !== 'object') {
    throw new Error(
      `ASKABLE_CUSTOMER_DEPLOYMENTS[${index}] must be an object`,
    );
  }

  const item = raw as Record<string, unknown>;
  const url = optionalString(item.url) ?? '';
  if (!url || !isHttpUrl(url)) {
    throw new Error(
      `ASKABLE_CUSTOMER_DEPLOYMENTS[${index}].url ` +
        'must be an http(s) URL',
    );
  }

  const description =
    optionalString(item.description) ??
    `Customer deployment ${url}`;
  const name =
    optionalString(item.name) ?? new URL(url).hostname;
  const siteId = optionalString(item.siteId);
  const skipIfRecordingUnsupported =
    item.skipIfRecordingUnsupported === true;

  return {
    url,
    description,
    name,
    siteId,
    skipIfRecordingUnsupported,
  };
}

function parseDeploymentsJson(
  json: string,
): CustomerDeployment[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error(
      'ASKABLE_CUSTOMER_DEPLOYMENTS must be valid JSON',
    );
  }

  if (!Array.isArray(parsed)) {
    throw new Error(
      'ASKABLE_CUSTOMER_DEPLOYMENTS must be a JSON array',
    );
  }

  return parsed.map(parseDeployment);
}

function parseUrlList(value: string): CustomerDeployment[] {
  return value
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .map((url, index) => {
      if (!isHttpUrl(url)) {
        throw new Error(
          `ASKABLE_CUSTOMER_E2E_URLS[${index}] ` +
            'must be an http(s) URL',
        );
      }
      return {
        url,
        description: `Customer deployment ${url}`,
        name: new URL(url).hostname,
      };
    });
}

/**
 * Load customer deployments from env.
 * Returns an empty list when neither env var is set.
 */
export function getCustomerDeployments(): CustomerDeployment[] {
  loadAskableEnv();

  const json =
    process.env.ASKABLE_CUSTOMER_DEPLOYMENTS?.trim();
  if (json) {
    return parseDeploymentsJson(json);
  }

  const urls = process.env.ASKABLE_CUSTOMER_E2E_URLS?.trim();
  if (urls) {
    return parseUrlList(urls);
  }

  return [];
}

export const CUSTOMER_DEPLOYMENTS: CustomerDeployment[] =
  getCustomerDeployments();
