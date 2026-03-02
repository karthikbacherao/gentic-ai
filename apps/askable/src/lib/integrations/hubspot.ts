import prisma from '@repo/database';

const HUBSPOT_BASE_URL =
  process.env.HUBSPOT_BASE_URL || 'https://api.hubapi.com';

function getHubspotApiKey(): string {
  const key = process.env.HUBSPOT_API_KEY;
  if (!key) {
    throw new Error('HUBSPOT_API_KEY not configured');
  }
  return key;
}

async function hubspotRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const apiKey = getHubspotApiKey();

  const res = await fetch(`${HUBSPOT_BASE_URL}${path}`, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      ...(options.headers || {}),
    },
    body: options.body,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `HubSpot API error for ${path}: ${res.status} ${res.statusText} - ${text}`
    );
  }

  if (res.status === 204) {
    return {} as T;
  }

  return (await res.json()) as T;
}

export interface HubspotContactInput {
  email: string;
  firstName?: string;
  lastName?: string;
  companyName?: string;
  phone?: string;
  website?: string;
  enrichmentProps?: Record<string, any>;
}

/**
 * Upsert a HubSpot contact based on email, attaching basic enrichment properties.
 * For now we use the simple create/update pattern; this can be evolved to use
 * a proper "search then update" flow if needed.
 */
export async function upsertHubspotContact(
  input: HubspotContactInput
): Promise<void> {
  if (!input.email) return;

  const properties: Record<string, any> = {
    email: input.email,
  };

  if (input.firstName) properties.firstname = input.firstName;
  if (input.lastName) properties.lastname = input.lastName;
  if (input.companyName) properties.company = input.companyName;
  if (input.phone) properties.phone = input.phone;
  if (input.website) properties.website = input.website;

  if (input.enrichmentProps) {
    for (const [key, value] of Object.entries(input.enrichmentProps)) {
      if (value === undefined || value === null) continue;
      // HubSpot requires lowercase property names; map enrichment keys to lowercase.
      const safeKey = key.toLowerCase();
      properties[safeKey] = value;
    }
  }

  try {
    await hubspotRequest<any>('/crm/v3/objects/contacts', {
      method: 'POST',
      body: JSON.stringify({ properties }),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);

    // Handle "Contact already exists" (409 Conflict) by updating the existing record.
    if (message.includes('409 Conflict') && message.includes('Existing ID:')) {
      const match = message.match(/Existing ID:\s*([0-9]+)/);
      const existingId = match?.[1];

      if (existingId) {
        await hubspotRequest<any>(`/crm/v3/objects/contacts/${existingId}`, {
          method: 'PATCH',
          body: JSON.stringify({ properties }),
        });
        return;
      }
    }

    // Re-throw if it's not the known conflict case or ID not parseable.
    throw err;
  }
}

