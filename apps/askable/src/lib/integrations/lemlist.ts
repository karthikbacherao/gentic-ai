import prisma from '@repo/database';
import { createLogger } from '@/lib/utils/logger';

const logger = createLogger('lemlist-webhook');
const apiLogger = createLogger('lemlist-api');

const LEMLIST_BASE_URL =
  process.env.LEMLIST_BASE_URL || 'https://api.lemlist.com/api';

// Default lead creation configuration for Lemlist campaign leads.
// Adjust these flags as needed or wire them to environment variables.
const LEMLIST_LEAD_CREATION_CONFIG = {
  deduplicate: true,
  linkedinEnrichment: false,
  findEmail: false,
  verifyEmail: false,
  findPhone: false,
} as const;

// Lead scoring weights for different channels/events. These are applied as
// *deltas* to AskCdPersonLead.leadScore when webhook events arrive.
const LEMLIST_LEAD_SCORE_WEIGHTS = {
  email: {
    sent: 0,
    opened: 2,
    clicked: 2,
    replied: 3,
    bounced: -2,
    unsubscribed: -100,
    failed: -2,
  },
  linkedin: {
    sent: 0,
    inviteAccepted: 4,
    conversationOpened: 2,
    replied: 3,
  },
  whatsapp: {
    opened: 2,
    replied: 3,
    failed: -100,
  },
  api: {
    unsubscribed: -100,
  },
} as const;

function getLeadScoreDelta(
  rawType: string,
  normalizedEventType: string
): number {
  const t = rawType.toLowerCase();
  const evt = normalizedEventType.toLowerCase();

  // Email channel
  if (t.includes('email')) {
    if (evt === 'sent') return LEMLIST_LEAD_SCORE_WEIGHTS.email.sent;
    if (evt === 'opened' || t.includes('opened'))
      return LEMLIST_LEAD_SCORE_WEIGHTS.email.opened;
    if (evt === 'clicked' || t.includes('clicked'))
      return LEMLIST_LEAD_SCORE_WEIGHTS.email.clicked;
    if (evt === 'replied' || t.includes('replied'))
      return LEMLIST_LEAD_SCORE_WEIGHTS.email.replied;
    if (evt === 'bounced' || t.includes('bounced'))
      return LEMLIST_LEAD_SCORE_WEIGHTS.email.bounced;
    if (
      evt === 'unsubscribed' ||
      t.includes('unsubscribed') ||
      t.includes('notinterested')
    )
      return LEMLIST_LEAD_SCORE_WEIGHTS.email.unsubscribed;
    if (evt === 'failed' || t.includes('failed'))
      return LEMLIST_LEAD_SCORE_WEIGHTS.email.failed;
  }

  // LinkedIn channel
  if (t.includes('linkedin')) {
    if (t.includes('inviteaccepted'))
      return LEMLIST_LEAD_SCORE_WEIGHTS.linkedin.inviteAccepted;
    if (t.includes('replied'))
      return LEMLIST_LEAD_SCORE_WEIGHTS.linkedin.replied;
    if (t.includes('visitdone') || t.includes('open') || t.includes('conversation'))
      return LEMLIST_LEAD_SCORE_WEIGHTS.linkedin.conversationOpened;
    if (t.includes('sent'))
      return LEMLIST_LEAD_SCORE_WEIGHTS.linkedin.sent;
  }

  // WhatsApp channel
  if (t.includes('whatsapp')) {
    if (t.includes('replied'))
      return LEMLIST_LEAD_SCORE_WEIGHTS.whatsapp.replied;
    if (t.includes('open'))
      return LEMLIST_LEAD_SCORE_WEIGHTS.whatsapp.opened;
    if (t.includes('failed'))
      return LEMLIST_LEAD_SCORE_WEIGHTS.whatsapp.failed;
  }

  // API-based unsubscribe / not interested
  if (t.includes('api')) {
    if (t.includes('unsubscribed') || t.includes('notinterested'))
      return LEMLIST_LEAD_SCORE_WEIGHTS.api.unsubscribed;
  }

  return 0;
}

function getLemlistAuthHeader(): string {
  // Prefer an explicit precomputed header if provided.
  const directHeader = process.env.LEMLIST_AUTH_HEADER;
  if (directHeader) {
    return directHeader;
  }

  const apiKey = process.env.LEMLIST_API_KEY;
  if (!apiKey) {
    throw new Error('LEMLIST_API_KEY not configured');
  }

  const raw = `:${apiKey}`;
  const encoded = Buffer.from(raw, 'utf8').toString('base64');
  return `Basic ${encoded}`;
}

async function lemlistRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${LEMLIST_BASE_URL}${path}`, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: getLemlistAuthHeader(),
      ...(options.headers || {}),
    },
    body: options.body,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `Lemlist API error for ${path}: ${res.status} ${res.statusText} - ${text}`
    );
  }

  if (res.status === 204) {
    return {} as T;
  }

  return (await res.json()) as T;
}

export interface LemlistLeadInput {
  campaignId: string;
  email: string;
  firstName?: string;
  lastName?: string;
  companyName?: string;
  jobTitle?: string;
  linkedinUrl?: string;
  phone?: string;
  companyDomain?: string;
  icebreaker?: string;
}

export interface LemlistLeadResponse {
  _id: string;
  email: string;
  campaignId?: string;
  campaignName?: string;
  companyName?: string;
  jobTitle?: string;
  companyDomain?: string;
  contactId?: string;
  [key: string]: any;
}

export async function createLemlistLeadInCampaign(
  input: LemlistLeadInput
): Promise<LemlistLeadResponse> {
  const { campaignId, ...lead } = input;

  try {
    apiLogger.info('Creating Lemlist lead in campaign', {
      campaignId,
      email: lead.email,
    });

    const params = new URLSearchParams({
      deduplicate: String(LEMLIST_LEAD_CREATION_CONFIG.deduplicate),
      linkedinEnrichment: String(
        LEMLIST_LEAD_CREATION_CONFIG.linkedinEnrichment
      ),
      findEmail: String(LEMLIST_LEAD_CREATION_CONFIG.findEmail),
      verifyEmail: String(LEMLIST_LEAD_CREATION_CONFIG.verifyEmail),
      findPhone: String(LEMLIST_LEAD_CREATION_CONFIG.findPhone),
    });

    const created = await lemlistRequest<LemlistLeadResponse>(
      `/campaigns/${encodeURIComponent(campaignId)}/leads?${params.toString()}`,
      {
        method: 'POST',
        body: JSON.stringify({
          email: lead.email,
          firstName: lead.firstName,
          lastName: lead.lastName,
          companyName: lead.companyName,
          jobTitle: lead.jobTitle,
          linkedinUrl: lead.linkedinUrl,
          phone: lead.phone,
          companyDomain: lead.companyDomain,
          icebreaker: lead.icebreaker,
        }),
      }
    );
    apiLogger.info('Created Lemlist lead in campaign', {
      campaignId,
      email: created.email,
      leadId: created._id,
    });
    return created;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    apiLogger.error('Failed to create Lemlist lead in campaign', {
      campaignId,
      email: lead.email,
      error: message,
    });
    throw error;
  }
}

export async function addLemlistLeadVariables(
  leadId: string,
  variables: Record<string, string>
): Promise<void> {
  apiLogger.info('Adding Lemlist variables to lead', {
    leadId,
    variableKeys: Object.keys(variables),
  });

  await lemlistRequest<any>(
    `/leads/${encodeURIComponent(leadId)}/variables?${Object.entries(
      variables
    )
      .filter(([, value]) => value != null)
      .map(
        ([key, value]) =>
          `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`
      )
      .join('&')}`,
    {
      method: 'POST',
    }
  );

  apiLogger.info('Added Lemlist variables to lead', {
    leadId,
    variableKeys: Object.keys(variables),
  });
}

/**
 * Normalize a subset of Lemlist webhook events into AskCdEmailEvent records.
 * This assumes a payload shape similar to:
 *
 * {
 *   "event": "emailOpened" | "emailClicked" | "emailReplied" | "emailBounced" | ...,
 *   "email": "lead@example.com",
 *   "campaignId": "abc123",
 *   "sequenceId": "seq1",
 *   "stepId": "step-1",
 *   "messageId": "msg-123",
 *   "timestamp": "2024-01-01T12:34:56.000Z",
 *   ...
 * }
 *
 * Adjust this mapping as needed to match your actual Lemlist webhook payload.
 */
export async function recordLemlistWebhookEvent(payload: any) {
  const eventTypeRaw: string = payload?.type || payload?.event || 'unknown';

  const email: string | undefined =
    payload?.email || payload?.recipient || payload?.recipientEmail;

  if (!email) {
    logger.warn('Lemlist webhook missing email', { payload });
    return;
  }

  // Find the person lead by email
  const person = await prisma.askCdPersonLead.findFirst({
    where: {
      email: email,
    },
  });

  if (!person) {
    logger.warn('Lemlist webhook: person not found for email', {
      email,
      eventType: eventTypeRaw,
    });
    return;
  }

  const tenantId = person.tenantId;
  const userId = person.userId;

  const raw = (eventTypeRaw || '').toString();
  const lower = raw.toLowerCase();

  // Normalize Lemlist webhook "type" field into our internal categories and
  // corresponding AskCdPersonLead.status values.
  let normalizedEventType: string = lower;
  let statusUpdate: string | null = null;

  switch (lower) {
    // High-level funnel / engagement states
    case 'contacted':
      normalizedEventType = 'contacted';
      statusUpdate = 'contacted';
      break;
    case 'hooked':
    case 'attracted':
    case 'warmed':
      normalizedEventType = lower;
      statusUpdate = 'warmed';
      break;
    case 'interested':
    case 'emailsinterested':
      normalizedEventType = 'interested';
      statusUpdate = 'interested';
      break;
    case 'notinterested':
    case 'emailsnotinterested':
      normalizedEventType = 'not_interested';
      statusUpdate = 'not-interested';
      break;

    // Email-centric batch events
    case 'emailssent':
      normalizedEventType = 'sent';
      statusUpdate = 'email-sent';
      break;
    case 'emailsopened':
      normalizedEventType = 'opened';
      statusUpdate = 'opened';
      break;
    case 'emailsclicked':
      normalizedEventType = 'clicked';
      statusUpdate = 'clicked';
      break;
    case 'emailsreplied':
      normalizedEventType = 'replied';
      statusUpdate = 'replied';
      break;
    case 'emailsbounced':
      normalizedEventType = 'bounced';
      statusUpdate = 'bounced';
      break;
    case 'emailssendfailed':
    case 'emailsfailed':
      normalizedEventType = 'failed';
      statusUpdate = 'send-failed';
      break;
    case 'emailsunsubscribed':
      normalizedEventType = 'unsubscribed';
      statusUpdate = 'unsubscribed';
      break;

    // Lifecycle / campaign-level events
    case 'paused':
      normalizedEventType = 'paused';
      statusUpdate = 'paused';
      break;
    case 'resumed':
      normalizedEventType = 'resumed';
      statusUpdate = 'resumed';
      break;
    case 'campaigncomplete':
      normalizedEventType = 'campaign_complete';
      // Do not force a terminal status here; leave as-is.
      break;

    // Fallback: keep existing substring-based normalization for any other
    // variants we haven't explicitly listed.
    default:
      normalizedEventType = lower;
      if (lower.includes('sent')) {
        normalizedEventType = 'sent';
        statusUpdate = 'email-sent';
      } else if (lower.includes('open')) {
        normalizedEventType = 'opened';
        statusUpdate = 'opened';
      } else if (lower.includes('click')) {
        normalizedEventType = 'clicked';
        statusUpdate = 'clicked';
      } else if (lower.includes('reply')) {
        normalizedEventType = 'replied';
        statusUpdate = 'replied';
      } else if (lower.includes('bounce')) {
        normalizedEventType = 'bounced';
        statusUpdate = 'bounced';
      } else if (lower.includes('unsubscribe')) {
        normalizedEventType = 'unsubscribed';
        statusUpdate = 'unsubscribed';
      }
      break;
  }

  const providerEventId: string | undefined =
    payload?._id || payload?.id || payload?.eventId;
  const messageId: string | undefined =
    payload?.messageId || payload?.emailId;
  const campaignId: string | undefined = payload?.campaignId;

  const timestamp =
    payload?.timestamp ||
    payload?.date ||
    payload?.createdAt ||
    null;

  const scoreDelta = getLeadScoreDelta(raw, normalizedEventType);

  const personUpdateData: any = {};
  if (statusUpdate) {
    personUpdateData.status = statusUpdate;
  }
  if (scoreDelta !== 0) {
    personUpdateData.leadScore = { increment: scoreDelta };
  }

  const txOps = [
    prisma.askCdEmailEvent.create({
      data: {
        tenantId,
        userId,
        personLeadId: person.id,
        provider: 'lemlist',
        providerEventId: providerEventId || null,
        messageId: messageId || null,
        campaignId: campaignId || null,
        eventType: normalizedEventType,
        eventAt: timestamp ? new Date(timestamp) : new Date(),
        payload,
      },
    }),
  ];

  await prisma.$transaction(async (tx) => {
    await tx.askCdEmailEvent.create({
      data: {
        tenantId,
        userId,
        personLeadId: person.id,
        provider: 'lemlist',
        providerEventId: providerEventId || null,
        messageId: messageId || null,
        campaignId: campaignId || null,
        eventType: normalizedEventType,
        eventAt: timestamp ? new Date(timestamp) : new Date(),
        payload,
      },
    });

    if (Object.keys(personUpdateData).length > 0) {
      await tx.askCdPersonLead.update({
        where: { id: person.id },
        data: personUpdateData,
      });
    }
  });
}

