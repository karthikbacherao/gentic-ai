/**
 * MailerLite Integration for Askable Internal Company Dashboard
 *
 * This module encapsulates all interactions with the MailerLite API for:
 * - Sending one-off emails to leads
 * - Enrolling leads into a preconfigured follow-up automation (3-day and 5-day follow-ups)
 * - Handling webhook events to update the Askable internal leads database
 *
 * How to configure in MailerLite (recommended operating model):
 *
 * 1. Create (in MailerLite UI) an automation that:
 *    - Is triggered when a subscriber joins a specific group (e.g. "Askable Demo Leads")
 *    - Sends the initial email immediately (we will still send our own initial email so this
 *      script can be changed if you prefer MailerLite to send the first message)
 *    - Adds a 3-day delay step and sends follow-up email #1
 *    - Adds a 5-day delay step (from automation start) and sends follow-up email #2
 *    - Uses links that include Askable demo URLs and optional Calendly links for scheduling demos
 *
 * 2. Copy the automation ID and group ID from MailerLite and configure the following env vars:
 *    - MAILERLITE_API_KEY:         Private API key from MailerLite
 *    - MAILERLITE_BASE_URL:        Defaults to "https://connect.mailerlite.com/api"
 *    - MAILERLITE_DEMO_GROUP_ID:   ID of the group that triggers the demo follow-up automation
 *    - MAILERLITE_DEMO_AUTOMATION_ID (optional): automation ID if you want to explicitly
 *      trigger an automation run via API in addition to group-based triggers.
 *
 * 3. Configure webhooks in MailerLite to point to:
 *    - https://<your-app-host>/api/internal/mailerlite/webhook
 *    and subscribe to events like:
 *    - subscriber.created, subscriber.updated
 *    - subscriber.added_to_group, subscriber.removed_from_group
 *    - subscriber.unsubscribed, subscriber.bounced, subscriber.spam
 *    - subscriber.email_opened, subscriber.email_clicked
 *
 * 4. In the webhook configuration, set a signing secret and expose it as:
 *    - MAILERLITE_WEBHOOK_SECRET
 *
 * You can update, extend, or replace any of the helper functions below without changing
 * other parts of the app as long as the exported function contracts are preserved.
 */

import prisma from '@repo/database';

const MAILERLITE_BASE_URL =
  process.env.MAILERLITE_BASE_URL || 'https://connect.mailerlite.com/api';

export interface MailerLiteSendEmailInput {
  tenantId: string;
  userId: string;
  personLeadId: string;
  email: string;
  subject: string;
  htmlBody: string;
  textBody?: string;
  /**
   * Optional full demo URL for this lead. When provided, we store it
   * on the MailerLite subscriber as a custom field for later automation.
   */
  demoUrl?: string;
  /**
   * Optional map of UTM parameters or extra metadata to be stored in the provider.
   */
  metadata?: Record<string, unknown>;
}

export interface MailerLiteSendEmailResult {
  messageId?: string;
  campaignId?: string;
  provider: 'mailerlite';
  raw?: unknown;
}

function getApiKey() {
  const apiKey = process.env.MAILERLITE_API_KEY;
  if (!apiKey) {
    throw new Error('MAILERLITE_API_KEY is not configured');
  }
  return apiKey;
}

async function mailerliteRequest<T>(
  path: string,
  options: RequestInit & { skipJsonParseOn204?: boolean } = {}
): Promise<T> {
  const apiKey = getApiKey();

  const res = await fetch(`${MAILERLITE_BASE_URL}${path}`, {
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
      `MailerLite API error for ${path}: ${res.status} ${res.statusText} - ${text}`
    );
  }

  if (options.skipJsonParseOn204 && res.status === 204) {
    return {} as T;
  }

  return (await res.json()) as T;
}

/**
 * Ensure the subscriber exists in MailerLite and belongs to the demo group.
 * Returns subscriber id and internal metadata.
 */
export async function ensureDemoSubscriber(params: {
  email: string;
  fullName?: string;
  tenantId: string;
  userId: string;
  personLeadId: string;
}): Promise<{ subscriberId: string; groups: string[] }> {
  const demoGroupId = process.env.MAILERLITE_DEMO_GROUP_ID;
  if (!demoGroupId) {
    throw new Error('MAILERLITE_DEMO_GROUP_ID is not configured');
  }

  // Create or update subscriber
  const payload: any = {
    email: params.email,
    fields: {
      name: params.fullName || '',
      tenant_id: params.tenantId,
      askable_lead_id: params.personLeadId,
    },
    groups: [demoGroupId],
  };

  // MailerLite v2 upsert pattern is POST /subscribers
  const data = await mailerliteRequest<{
    data: { id: string; groups?: { id: string }[] };
  }>('/subscribers', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  const subscriberId = data.data.id;
  const groups = (data.data.groups || []).map((g) => g.id);

  // Persist last provider metadata on the person lead record
  await prisma.askCdPersonLead.update({
    where: { id: params.personLeadId },
    data: {
      lastProvider: 'mailerlite',
      lastProviderId: subscriberId,
    },
  });

  return { subscriberId, groups };
}

/**
 * Send a single email via MailerLite. This uses the "single campaign" style
 * API (if available) or falls back to triggering an automation by adding
 * a subscriber to the configured group.
 *
 * For this internal dashboard we:
 * - Ensure the subscriber exists and is in the demo group (which should
 *   already have 3-day and 5-day follow-up steps inside MailerLite).
 * - Optionally send a transactional email if your MailerLite account supports it.
 */
export async function sendEmailViaMailerLite(
  input: MailerLiteSendEmailInput
): Promise<MailerLiteSendEmailResult> {
  // Kept for backward compatibility, but no-op for sending.
  // Prefer using ensureDemoSubscriber + direct nodemailer email sending instead.
  const { subscriberId } = await ensureDemoSubscriber({
    email: input.email,
    fullName: undefined,
    tenantId: input.tenantId,
    userId: input.userId,
    personLeadId: input.personLeadId,
  });

  if (input.demoUrl) {
    try {
      await mailerliteRequest<any>(`/subscribers/${subscriberId}`, {
        method: 'PUT',
        body: JSON.stringify({
          fields: {
            'demo-url': input.demoUrl,
          },
        }),
      });
    } catch (err) {
      console.error('[mailerlite] Failed to update demo-url field', {
        error: err instanceof Error ? err.message : String(err),
        subscriberId,
      });
    }
  }

  return {
    provider: 'mailerlite',
  };
}

/**
 * Create a draft MailerLite automation for Askable demo follow-ups.
 *
 * This helper only creates the empty automation shell. You will still
 * configure the actual steps (delays and emails) in the MailerLite UI:
 *
 * 1) Trigger: subscriber joins the "Askable Demo Leads" group.
 * 2) Delay: wait 2–3 days.
 *    - Branch A (clicked demo link): send Calendly invite email
 *      (e.g. to https://calendar.app.google/6B7qimdCDFTEFrPF8).
 *    - Branch B (no click): send richer "voice-led sales" nudge email.
 * 3) Final delay: wait until day 7.
 *    - If still no click: send a final reminder about Askable's value.
 */
export async function createAskableDemoFollowupAutomation(
  name = 'Askable Demo Follow-up Automation'
): Promise<{ id: string }> {
  const payload = { name };
  const result = await mailerliteRequest<{ data: { id: string } }>(
    '/automations',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );

  return { id: result.data.id };
}

/**
 * Verify MailerLite webhook signatures.
 * MailerLite sends an `X-MailerLite-Signature` header containing an HMAC-SHA256
 * signature of the raw request body using your webhook secret.
 */
export function verifyMailerLiteSignature(rawBody: string, signature?: string | null): boolean {
  const secret = process.env.MAILERLITE_WEBHOOK_SECRET;
  if (!secret) {
    // If not configured, treat verification as disabled (useful for local/dev testing).
    return true;
  }
  if (!signature) return false;

  const crypto = require('crypto') as typeof import('crypto');
  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBody, 'utf8')
    .digest('hex');

  // Use timing-safe comparison
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

/**
 * Normalize a subset of MailerLite webhook events into AskCdEmailEvent records.
 * This is intentionally minimal and focused on engagement signals we care about.
 */
export async function recordMailerLiteWebhookEvent(payload: any) {
  // Expect a shape similar to MailerLite v2 webhooks:
  // {
  //   "event": "subscriber.clicked",
  //   "data": {
  //     "id": "...",
  //     "email": "...",
  //     "fields": { "askable_lead_id": "...", "tenant_id": "..." },
  //     "campaign_id": "...",
  //     ...
  //   }
  // }

  const eventType: string = payload?.event || 'unknown';
  const data = payload?.data || {};
  const fields = data?.fields || {};

  const personLeadId: string | undefined = fields.askable_lead_id;
  const tenantId: string | undefined = fields.tenant_id;

  if (!personLeadId || !tenantId) {
    // Without lead context we cannot map back into our DB.
    return;
  }

  const person = await prisma.askCdPersonLead.findUnique({
    where: { id: personLeadId },
  });
  if (!person) {
    return;
  }

  // Map MailerLite events to our internal statuses
  let statusUpdate: string | null = null;
  let normalizedEventType: string = eventType;

  // Track demo link clicks specially
  const clickedUrl: string | undefined = (data as any)?.url || (data as any)?.link;
  const isDemoClick =
    eventType.includes('clicked') &&
    typeof clickedUrl === 'string' &&
    clickedUrl.includes('askable.gentic.in/demo/');

  if (isDemoClick) {
    normalizedEventType = 'demo_click';
    statusUpdate = 'demo-clicked';

    // Also update a custom counter field on the MailerLite subscriber
    // so that future automations can act on "demo-clicked" count.
    const subscriberId: string | undefined =
      (data as any)?.subscriber_id || (data as any)?.id;
    if (subscriberId) {
      try {
        // Try to infer current counter value from event fields if present
        const currentField = (fields as any)['demo-clicked'];
        let currentCount =
          typeof currentField === 'number'
            ? currentField
            : parseInt(
                typeof currentField === 'string' ? currentField : '0',
                10
              );
        if (!Number.isFinite(currentCount) || currentCount < 0) {
          currentCount = 0;
        }
        const nextCount = currentCount + 1;

        await mailerliteRequest<any>(`/subscribers/${subscriberId}`, {
          method: 'PUT',
          body: JSON.stringify({
            fields: {
              'demo-clicked': nextCount,
            },
          }),
        });
      } catch (err) {
        // Log and continue; webhook processing should not fail just because
        // the custom field update did.
        console.error('[mailerlite] Failed to update demo-clicked field', {
          error: err instanceof Error ? err.message : String(err),
          subscriberId,
        });
      }
    }
  } else {
    if (eventType.includes('opened')) statusUpdate = 'opened';
    if (eventType.includes('clicked')) statusUpdate = 'clicked';
    if (eventType.includes('unsubscribed')) statusUpdate = 'unsubscribed';
    if (eventType.includes('bounced')) statusUpdate = 'bounced';
  }

  await prisma.$transaction([
    prisma.askCdEmailEvent.create({
      data: {
        tenantId,
        userId: person.userId,
        personLeadId: person.id,
        provider: 'mailerlite',
        providerEventId: data.id ?? null,
        messageId: data.message_id ?? null,
        campaignId: data.campaign_id ?? null,
        eventType: normalizedEventType,
        eventAt: data.timestamp ? new Date(data.timestamp) : new Date(),
        payload,
      },
    }),
    ...(statusUpdate
      ? [
          prisma.askCdPersonLead.update({
            where: { id: person.id },
            data: { status: statusUpdate },
          }),
        ]
      : []),
  ]);
}

