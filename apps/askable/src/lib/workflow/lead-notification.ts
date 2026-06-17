/**
 * Lead Notification Workflow Utilities
 * 
 * Functions for handling lead notification workflow steps:
 * - Creating demo
 * - Drafting sales email
 * - Adding the lead to a Lemlist email campaign (with drafted copy as variables)
 * - Sending approval emails
 * - Sending final sales emails
 */

import { GoogleGenAI } from '@google/genai';
import { createLogger } from '@/lib/utils/logger';
import {
  createLemlistLeadInCampaign,
  addLemlistLeadVariables,
} from '@/lib/integrations/lemlist';
import { createWorkflowStep, updateWorkflowStepStatus, addWorkflowUpdate, getWorkflow, updateWorkflowStatus, WorkflowStatus } from './workflow-manager';
import { WorkflowStepStatus, WorkflowUpdateType } from './workflow-manager';

const logger = createLogger('lead-notification-workflow');

/**
 * When true, skip admin approval and send the drafted sales email immediately.
 * Set LEAD_NOTIFICATION_AUTO_APPROVE=true (or 1/yes/on).
 */
export function isLeadNotificationAutoApproveEnabled(): boolean {
  const raw = process.env.LEAD_NOTIFICATION_AUTO_APPROVE;
  if (raw === undefined || String(raw).trim() === '') {
    return false;
  }
  const normalized = String(raw).trim().toLowerCase();
  if (['0', 'false', 'no', 'off'].includes(normalized)) return false;
  return true;
}

function getSalesCcEmails(): string[] {
  const salesEmails = process.env.SALES_EMAILS || process.env.ASKABLE_SALES_EMAILS;
  if (!salesEmails) return [];
  return salesEmails.split(',').map((entry) => entry.trim()).filter(Boolean);
}

export interface LeadData {
  email: string;
  name?: string;
  phoneNumber?: string;
  website?: string;
  businessName?: string;
  [key: string]: any;
}

/**
 * List of known generic email providers (common free email services)
 * This list can be extended as needed
 */
const GENERIC_EMAIL_PROVIDERS = [
  'gmail.com',
  'yahoo.com',
  'yahoo.co.uk',
  'yahoo.co.in',
  'hotmail.com',
  'outlook.com',
  'live.com',
  'msn.com',
  'aol.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'protonmail.com',
  'proton.me',
  'zoho.com',
  'mail.com',
  'gmx.com',
  'yandex.com',
  'rediffmail.com',
  'inbox.com',
  'fastmail.com',
  'tutanota.com',
  'hey.com',
];

/**
 * Check if a domain is a generic email provider
 */
function isGenericEmailProvider(domain: string): boolean {
  if (!domain) return false;
  const normalizedDomain = domain.toLowerCase().trim();
  return GENERIC_EMAIL_PROVIDERS.includes(normalizedDomain);
}

/**
 * Check if lead has a legitimate business domain
 * Returns true if:
 * - Has a website (assumed to be business)
 * - Email domain is NOT a generic email provider
 */
export function isBusinessLead(leadData: LeadData): boolean {
  // If website is provided, assume it's a business
  if (leadData.website) {
    return true;
  }

  // Check email domain
  if (leadData.email && leadData.email.includes('@')) {
    const domain = leadData.email.split('@')[1]?.trim().toLowerCase();
    if (domain) {
      return !isGenericEmailProvider(domain);
    }
  }

  // If we can't determine, default to business (safer to create demo)
  return true;
}

/**
 * Extract a clean domain from lead data.
 * - If website is present: use its hostname (strip path/query)
 * - Else if email is present: use the email domain (after '@')
 */
function getLeadDomain(leadData: LeadData): string | null {
  // Prefer website if available
  if (leadData.website) {
    try {
      const raw = leadData.website.trim();
      const withScheme = raw.startsWith('http://') || raw.startsWith('https://') ? raw : `https://${raw}`;
      const url = new URL(withScheme);
      return url.hostname || null;
    } catch {
      // Fall through to email-based domain
    }
  }

  // Fallback: derive from email domain
  if (leadData.email && leadData.email.includes('@')) {
    const domain = leadData.email.split('@')[1]?.trim();
    return domain || null;
  }

  return null;
}

/**
 * Step 1: Create demo for the lead
 */
export async function createDemoForLead(
  workflowId: string,
  userId: string,
  leadData: LeadData,
  stepOrder: number
) {
  const stepId = 'create-demo';
  let step;

  try {
    // Create workflow step
    step = await createWorkflowStep(workflowId, {
      stepId,
      title: 'Create Demo',
      description: `Creating demo for lead: ${leadData.email}`,
      order: stepOrder,
    }, userId);

    await updateWorkflowStepStatus(step.id, WorkflowStepStatus.RUNNING);
    await addWorkflowUpdate(
      workflowId,
      userId,
      WorkflowUpdateType.PROGRESS,
      `Creating demo for ${leadData.email}...`,
      step.id
    );

    // Call create-demo API
    const apiBaseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    // Use only the domain name as the URL input for demo creation
    const domain = getLeadDomain(leadData);
    const demoUrl = domain ? `https://${domain}` : (leadData.website || leadData.email);
    
    const response = await fetch(`${apiBaseUrl}/api/create-customer-demo`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url: demoUrl }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: 'Failed to create demo' }));
      throw new Error(errorData.message || 'Failed to create demo');
    }

    const demoData = await response.json();

    // Convert demo URL to full URL if it's just a path.
    // IMPORTANT: Always use a non-localhost base for links that go into emails,
    // so that even when this workflow runs on dev, recipients get a production URL.
    const demoBaseUrl =
      process.env.LEAD_WORKFLOW_BASE_URL || 'https://askable.gentic.in';
    
    let fullDemoUrl = demoData.demoUrl;
    if (fullDemoUrl && fullDemoUrl.startsWith('/')) {
      // It's a path, prepend base URL
      fullDemoUrl = `${demoBaseUrl}${fullDemoUrl}`;
    } else if (demoData.slug && !fullDemoUrl) {
      // If we only have a slug, construct the full URL
      fullDemoUrl = `${demoBaseUrl}/demo/${demoData.slug}`;
    }

    await updateWorkflowStepStatus(step.id, WorkflowStepStatus.COMPLETED, {
      demoData,
      demoUrl: demoData.demoUrl, // Keep original path
      fullDemoUrl, // Store full URL
      slug: demoData.slug,
    });

    await addWorkflowUpdate(
      workflowId,
      userId,
      WorkflowUpdateType.SUCCESS,
      `Demo created successfully: ${fullDemoUrl || demoData.slug}`,
      step.id
    );

    return {
      ...demoData,
      fullDemoUrl, // Include full URL in return value
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.error('Error creating demo for lead', {
      error: errorMessage,
      workflowId,
      leadData,
    });

    if (step) {
      await updateWorkflowStepStatus(step.id, WorkflowStepStatus.FAILED, undefined, errorMessage);
      await addWorkflowUpdate(
        workflowId,
        userId,
        WorkflowUpdateType.ERROR,
        `Failed to create demo: ${errorMessage}`,
        step.id
      );
    }

    throw error;
  }
}

/**
 * Step 2a: Draft standard sales email for generic email leads (no demo)
 */
export async function draftStandardSalesEmail(
  workflowId: string,
  userId: string,
  leadData: LeadData,
  stepOrder: number
){
  const stepId = 'draft-standard-email';
  let step;

  try {
    step = await createWorkflowStep(workflowId, {
      stepId,
      title: 'Draft Standard Sales Email',
      description: `Drafting standard sales email for ${leadData.email} (generic email provider)`,
      order: stepOrder,
    }, userId);

    await updateWorkflowStepStatus(step.id, WorkflowStepStatus.RUNNING);
    await addWorkflowUpdate(
      workflowId,
      userId,
      WorkflowUpdateType.PROGRESS,
      `Drafting standard sales email for ${leadData.email}...`,
      step.id
    );

    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      throw new Error('GOOGLE_GENERATIVE_AI_API_KEY not configured');
    }

    // Build context about the lead
    const businessContext = leadData.businessName
      ? `Business: ${leadData.businessName}`
      : '';

    // Sender identity for signature – fully specified so AI doesn't leave placeholders
    const standardSenderName = process.env.ASKABLE_SENDER_NAME || 'Askable Sales Team';
    const standardSenderTitle = process.env.ASKABLE_SENDER_TITLE || 'Sales';
    // Schedule demo URL (used explicitly in CTA)
    const askableDemoUrl =
      process.env.ASKABLE_SCHEDULE_DEMO_URL || 'https://askable.gentic.in';
    const demoCtaLine = `See a demo of Askable - ${askableDemoUrl}`;

    const emailPrompt = `You are a sales email writer for Askable, an AI-powered voice assistant platform that helps businesses provide 24/7 customer support and sales assistance.

Lead Information:
- Name: ${leadData.name || leadData.email}
- Email: ${leadData.email}
- Phone: ${leadData.phoneNumber || 'Not provided'}
${businessContext ? `- ${businessContext}` : ''}

Note: This lead uses a generic email provider (like Gmail, Yahoo, etc.), so they may not have a business website yet. Focus on how Askable can help them start or grow their business.

Write a crisp, professional sales email that:
1. Positions Askable favorably as a solution for businesses
2. Is personalized based on the lead's name
3. Highlights key benefits: 24/7 availability, multilingual support, lead generation, customer support automation
4. Encourages them to learn more about Askable
5. Is concise (2-3 short paragraphs maximum)
6. Has a professional but friendly tone

Important formatting and completeness rules:
- The email must be fully ready to send as-is. DO NOT leave any template fields or placeholders like [Your Name], [Company], [Signature], etc.
- Use the following sender identity in the signature:
  - Name: ${standardSenderName}
  - Title: ${standardSenderTitle}
  - Company: Askable
- At the end of the email body, include a complete signature block, for example:

Best regards,
${standardSenderName}
${standardSenderTitle}
Askable

Do NOT output generic placeholders. Always fill in the actual sender name and title as given above.

Call-to-action and link rules:
- The email MUST include this exact call-to-action line on its own line, copied verbatim:
  ${demoCtaLine}
- Place the CTA line after the main body paragraphs and before the signature.
- Do NOT use HTML tags, markdown links, or alternate CTA wording such as "schedule a demo here".
- The CTA line must include the full URL as plain text.

Subject line should be compelling and personalized.

Format your response as JSON with "subject" and "body" fields. The body must be plain-text email content (no HTML tags) with blank lines between paragraphs, and must already include the exact CTA line and complete signature block.`;

    const genAI = new GoogleGenAI({ apiKey });
    const result = await genAI.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: emailPrompt,
    });

    const responseText = (result as any)?.outputText
      || (result as any)?.candidates?.[0]?.content?.parts?.map((p: any) => p?.text).filter(Boolean).join('\n')
      || '';

    // Try to parse JSON from response
    let emailDraft;
    try {
      // Extract JSON from markdown code blocks if present
      const jsonMatch = responseText.match(/```(?:json)?\s*(\{[\s\S]*\})\s*```/) || 
                        responseText.match(/\{[\s\S]*\}/);
      const jsonStr = jsonMatch ? jsonMatch[1] : responseText;
      emailDraft = JSON.parse(jsonStr);
    } catch (parseError) {
      // If JSON parsing fails, create a structured response from the text
      const lines = responseText.split('\n');
      const subjectLine = lines.find(line => line.toLowerCase().includes('subject')) || 
                         `Welcome to Askable - ${leadData.name || 'Transform Your Customer Experience'}`;
      const subject = subjectLine.replace(/subject:?\s*/i, '').trim();
      
      emailDraft = {
        subject: subject || `Welcome to Askable - ${leadData.name || 'Transform Your Customer Experience'}`,
        body: responseText.replace(/subject:.*\n/i, '').trim() || responseText,
      };
    }

    // Ensure we have both subject and body
    if (!emailDraft.subject) {
      emailDraft.subject = `Welcome to Askable - ${
        leadData.name || 'Transform Your Customer Experience'
      }`;
    }
    if (!emailDraft.body) {
      emailDraft.body = responseText;
    }

    // Normalize body to plain text with preserved line breaks (handles HTML from model)
    if (typeof emailDraft.body === 'string') {
      const { ensureEmailCtaLine } = await import('@/lib/email/resend');
      emailDraft.body = ensureEmailCtaLine(emailDraft.body, demoCtaLine, askableDemoUrl);
    }

    await updateWorkflowStepStatus(step.id, WorkflowStepStatus.COMPLETED, {
      emailDraft,
      isStandardEmail: true, // Mark as standard email (no demo)
    });

    await addWorkflowUpdate(
      workflowId,
      userId,
      WorkflowUpdateType.SUCCESS,
      `Standard sales email drafted successfully (no demo - generic email provider)`,
      step.id
    );

    return emailDraft;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.error('Error drafting standard sales email', {
      error: errorMessage,
      workflowId,
      leadData,
    });

    if (step) {
      await updateWorkflowStepStatus(step.id, WorkflowStepStatus.FAILED, undefined, errorMessage);
      await addWorkflowUpdate(
        workflowId,
        userId,
        WorkflowUpdateType.ERROR,
        `Failed to draft standard email: ${errorMessage}`,
        step.id
      );
    }

    throw error;
  }
}

/**
 * Step 2: Draft sales email for the lead (with demo)
 */
export async function draftSalesEmail(
  workflowId: string,
  userId: string,
  leadData: LeadData,
  demoData: any,
  stepOrder: number
) {
  const stepId = 'draft-email';
  let step;

  try {
    step = await createWorkflowStep(workflowId, {
      stepId,
      title: 'Draft Sales Email',
      description: `Drafting personalized sales email for ${leadData.email}`,
      order: stepOrder,
    }, userId);

    await updateWorkflowStepStatus(step.id, WorkflowStepStatus.RUNNING);
    await addWorkflowUpdate(
      workflowId,
      userId,
      WorkflowUpdateType.PROGRESS,
      `Drafting sales email for ${leadData.email}...`,
      step.id
    );

    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      throw new Error('GOOGLE_GENERATIVE_AI_API_KEY not configured');
    }

    // Build context about the lead's business
    const businessContext = leadData.website 
      ? `Website: ${leadData.website}`
      : leadData.businessName
      ? `Business: ${leadData.businessName}`
      : '';

    // Get full demo URL (use fullDemoUrl if available, otherwise construct it)
    const emailDemoBaseUrl =
      process.env.LEAD_WORKFLOW_BASE_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      'https://askable.gentic.in';
    
    let fullDemoUrl = '';
    if (demoData?.fullDemoUrl) {
      fullDemoUrl = demoData.fullDemoUrl;
    } else if (demoData?.demoUrl) {
      fullDemoUrl = demoData.demoUrl.startsWith('http') 
        ? demoData.demoUrl 
        : `${emailDemoBaseUrl}${demoData.demoUrl}`;
    } else if (demoData?.slug) {
      fullDemoUrl = `${emailDemoBaseUrl}/demo/${demoData.slug}`;
    }

    const demoCtaUrl = fullDemoUrl || 'https://askable.gentic.in';
    const demoCtaLine = `See a demo of Askable - ${demoCtaUrl}`;

    // Sender identity for signature – default to founder tone for outbound emails
    const senderName =
      process.env.ASKABLE_SENDER_NAME || 'Karthik Bacherao';
    const senderTitle =
      process.env.ASKABLE_SENDER_TITLE || 'Founder, Gentic AI';

    // Map step order to a sequence stage so the model can follow different
    // guidelines for initial, follow-up, and final reminder emails.
    const sequenceStage =
      stepOrder === 2 ? 'INITIAL' : stepOrder === 3 ? 'FOLLOW_UP' : 'FINAL';

    const emailPrompt = `You are helping Karthik Bacherao, founder of Gentic AI, write founder-style plain-text emails about Askable, an AI-powered voice-led assistant that helps businesses run Sales and Customer Support conversations over voice.

Lead Information:
- Name: ${leadData.name || leadData.email}
- Email: ${leadData.email}
- Phone: ${leadData.phoneNumber || 'Not provided'}
${businessContext ? `- ${businessContext}` : ''}
${fullDemoUrl ? `- Demo URL: ${fullDemoUrl}` : ''}
Sequence stage for this email: ${sequenceStage}

Write a crisp, founder-style **plain-text** email that follows the rules for the given sequence stage:

IF sequenceStage == "INITIAL":
- Subject: concise, personalized if possible, but no clickbait.
- Body:
  1) First line: Karthik introduces himself as founder of Gentic AI and introduces Askable in a single short sentence (e.g. \"I'm Karthik Bacherao, founder of Gentic AI – we built Askable, a voice-led AI agent for sales and customer support.\").
  2) Second short paragraph (1–2 sentences): call out one likely pain point this business/contact might have (support volume, missed leads, call-center overhead, etc.), optionally referencing any relevant detail from the lead information above, and make sure to mention how Askable addresses it.
  3) Include this exact call-to-action line on its own line, copied verbatim:
     ${demoCtaLine}

IF sequenceStage == "FOLLOW_UP":
- Subject: very short, polite follow-up (e.g. \"Quick follow-up on Askable demo\").
- Body:
  - A short reminder that Karthik emailed a couple of days ago with a personalized Askable demo.
  - One concise sentence restating what Askable does for them.
  - Include this exact call-to-action line on its own line, copied verbatim:
    ${demoCtaLine}

IF sequenceStage == "FINAL":
- Subject: clearly marked as a final reminder (e.g. starting with \"Final reminder:\" or \"Final reminder -\").
- Body:
  - Briefly reference that this is a final reminder about their personalized Askable demo.
  - Mention that the demo is created specifically for their company and will be automatically deleted in 5 days if unused.
  - Include this exact call-to-action line on its own line, copied verbatim:
    ${demoCtaLine}

Important formatting and completeness rules:
- The email must be fully ready to send as-is. DO NOT leave any template fields or placeholders like [Your Name], [Company], [Signature], etc.
- Use the following sender identity in the signature:
  - Sender: ${senderName}
  - Title: ${senderTitle}
- At the end of the email body, include a complete signature block, for example:

Best regards,
${senderName}
Askable Voice-led Sales & Support

Do NOT output generic placeholders. Always fill in the actual sender name and title as given above.

Call-to-action and link rules:
- The email MUST include this exact call-to-action line on its own line, copied verbatim:
  ${demoCtaLine}
- Place the CTA line after the main body paragraphs and before the signature.
- Do NOT use HTML tags, markdown links, or alternate CTA wording such as "schedule a demo here".
- The CTA line must include the full URL as plain text.
- The email MUST NOT contain any other URLs besides the one in the CTA line.

Subject line should be compelling and personalized.

Format your response as JSON with "subject" and "body" fields. The body must be plain-text email content (no HTML tags) and must already include the complete signature block. Ensure the body contains the exact CTA line once, as plain text.`;

    const genAI = new GoogleGenAI({ apiKey });
    const result = await genAI.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: emailPrompt,
    });

    const responseText =
      (result as any)?.outputText ||
      ((result as any)?.candidates || [])
        .map((c: any) =>
          (c?.content?.parts || [])
            .map((p: any) => p?.text)
            .filter(Boolean)
            .join('\n')
        )
        .filter(Boolean)
        .join('\n') ||
      '';

    // Try to parse JSON from response
    let emailDraft;
    try {
      // Extract JSON from markdown code blocks if present
      const jsonMatch = responseText.match(/```(?:json)?\s*(\{[\s\S]*\})\s*```/) || 
                        responseText.match(/\{[\s\S]*\}/);
      const jsonStr = jsonMatch ? jsonMatch[1] : responseText;
      emailDraft = JSON.parse(jsonStr);
    } catch (parseError) {
      // If JSON parsing fails, create a structured response from the text
      const lines = responseText.split('\n');
      const subjectLine = lines.find(line => line.toLowerCase().includes('subject')) || 
                         `Welcome to Askable - ${leadData.name || 'Transform Your Customer Experience'}`;
      const subject = subjectLine.replace(/subject:?\s*/i, '').trim();
      
      emailDraft = {
        subject: subject || `Welcome to Askable - ${leadData.name || 'Transform Your Customer Experience'}`,
        body: responseText.replace(/subject:.*\n/i, '').trim() || responseText,
      };
    }

    // Ensure we have both subject and body (plain text)
    if (!emailDraft.subject) {
      emailDraft.subject = `Welcome to Askable - ${
        leadData.name || 'Transform Your Customer Experience'
      }`;
    }
    if (!emailDraft.body) {
      emailDraft.body = responseText;
    }

    // Normalize body to plain text with preserved line breaks (handles HTML from model)
    if (typeof emailDraft.body === 'string') {
      const { ensureEmailCtaLine } = await import('@/lib/email/resend');
      emailDraft.body = ensureEmailCtaLine(emailDraft.body, demoCtaLine, demoCtaUrl);
    }

    await updateWorkflowStepStatus(step.id, WorkflowStepStatus.COMPLETED, {
      emailDraft,
    });

    await addWorkflowUpdate(
      workflowId,
      userId,
      WorkflowUpdateType.SUCCESS,
      `Sales email drafted successfully`,
      step.id
    );

    return emailDraft;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.error('Error drafting sales email', {
      error: errorMessage,
      workflowId,
      leadData,
    });

    if (step) {
      await updateWorkflowStepStatus(step.id, WorkflowStepStatus.FAILED, undefined, errorMessage);
      await addWorkflowUpdate(
        workflowId,
        userId,
        WorkflowUpdateType.ERROR,
        `Failed to draft email: ${errorMessage}`,
        step.id
      );
    }

    throw error;
  }
}

/**
 * Resolve Lemlist campaign ID for lead-notification (demo campaign fallback).
 */
function getLeadNotificationLemlistCampaignId(): string | undefined {
  return (
    process.env.LEMLIST_LEAD_NOTIFICATION_CAMPAIGN_ID ||
    process.env.LEMLIST_ASKABLE_DEMO_CAMPAIGN_ID ||
    undefined
  );
}

/**
 * Whether to push drafted copy as Lemlist custom variables `initialEmailSubject` / `initialEmailBody`.
 * Set LEMLIST_LEAD_NOTIFICATION_INCLUDE_INITIAL_EMAIL=false to add the lead to the campaign without those fields.
 * Default: true (backward compatible).
 */
function shouldIncludeInitialEmailInLemlistVariables(): boolean {
  const raw = process.env.LEMLIST_LEAD_NOTIFICATION_INCLUDE_INITIAL_EMAIL;
  if (raw === undefined || String(raw).trim() === '') {
    return false;
  }
  const s = String(raw).trim().toLowerCase();
  if (['0', 'false', 'no', 'off'].includes(s)) return false;
  if (['1', 'true', 'yes', 'on'].includes(s)) return true;
  return true;
}

function splitLeadDisplayName(name?: string): { firstName?: string; lastName?: string } {
  if (!name || !String(name).trim()) return {};
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return { firstName: parts[0] };
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
}

function resolveDemoUrlForLemlist(
  demoData: { fullDemoUrl?: string; demoUrl?: string; slug?: string } | null | undefined
): string | undefined {
  if (!demoData) return undefined;
  if (demoData.fullDemoUrl) return demoData.fullDemoUrl;
  const base =
    process.env.LEAD_WORKFLOW_BASE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'https://askable.gentic.in';
  const b = base.replace(/\/$/, '');
  if (demoData.demoUrl) {
    const d = demoData.demoUrl;
    if (d.startsWith('http')) return d;
    return d.startsWith('/') ? `${b}${d}` : `${b}/${d}`;
  }
  if (demoData.slug) {
    return `${b}/demo/${demoData.slug}`;
  }
  return undefined;
}

/**
 * Step: Add lead to Lemlist email campaign.
 * Optionally syncs drafted email as `initialEmailSubject` / `initialEmailBody` (see LEMLIST_LEAD_NOTIFICATION_INCLUDE_INITIAL_EMAIL).
 * Skips gracefully when campaign ID or Lemlist auth is not configured; does not fail the overall workflow on API errors.
 */
export async function addLeadToLemlistCampaign(
  workflowId: string,
  userId: string,
  leadData: LeadData,
  emailDraft: { subject: string; body: string },
  demoData: { fullDemoUrl?: string; demoUrl?: string; slug?: string } | null | undefined,
  stepOrder: number
): Promise<{
  skipped?: boolean;
  reason?: string;
  lemlistLeadId?: string;
  error?: string;
}> {
  const stepId = 'add-lemlist-campaign';
  let step: { id: string } | undefined;

  const campaignId = getLeadNotificationLemlistCampaignId();
  const hasLemlistAuth = !!(
    process.env.LEMLIST_AUTH_HEADER || process.env.LEMLIST_API_KEY
  );

  try {
    step = await createWorkflowStep(
      workflowId,
      {
        stepId,
        title: 'Add to Lemlist campaign',
        description: `Add ${leadData.email} to Lemlist email campaign`,
        order: stepOrder,
      },
      userId
    );

    await updateWorkflowStepStatus(step.id, WorkflowStepStatus.RUNNING);
    await addWorkflowUpdate(
      workflowId,
      userId,
      WorkflowUpdateType.PROGRESS,
      `Adding lead to Lemlist campaign...`,
      step.id
    );

    if (!campaignId) {
      const reason =
        'LEMLIST_LEAD_NOTIFICATION_CAMPAIGN_ID or LEMLIST_ASKABLE_DEMO_CAMPAIGN_ID not configured';
      logger.warn(reason, { workflowId, leadEmail: leadData.email });
      await updateWorkflowStepStatus(step.id, WorkflowStepStatus.SKIPPED, {
        reason,
      });
      await addWorkflowUpdate(
        workflowId,
        userId,
        WorkflowUpdateType.WARNING,
        `Lemlist: skipped (${reason})`,
        step.id
      );
      return { skipped: true, reason };
    }

    if (!hasLemlistAuth) {
      const reason = 'LEMLIST_API_KEY or LEMLIST_AUTH_HEADER not configured';
      logger.warn(reason, { workflowId });
      await updateWorkflowStepStatus(step.id, WorkflowStepStatus.SKIPPED, { reason });
      await addWorkflowUpdate(
        workflowId,
        userId,
        WorkflowUpdateType.WARNING,
        `Lemlist: skipped (${reason})`,
        step.id
      );
      return { skipped: true, reason };
    }

    const { firstName, lastName } = splitLeadDisplayName(leadData.name);
    const companyDomain = getLeadDomain(leadData) || undefined;
    const demoUrl = resolveDemoUrlForLemlist(demoData);

    const created = await createLemlistLeadInCampaign({
      campaignId,
      email: leadData.email,
      firstName,
      lastName,
      companyName: leadData.businessName,
      phone: leadData.phoneNumber,
      companyDomain: companyDomain || undefined,
      icebreaker: demoUrl ? `Personalized Askable demo: ${demoUrl}` : undefined,
    });

    const lemlistLeadId = created?._id;
    if (!lemlistLeadId) {
      throw new Error('Lemlist did not return a lead id');
    }

    const includeInitialEmail = shouldIncludeInitialEmailInLemlistVariables();

    // Align variable names with internal email-lead workflow when initial-email sync is enabled.
    const variables: Record<string, string> = {};
    if (includeInitialEmail) {
      variables.initialEmailSubject = emailDraft.subject;
      variables.initialEmailBody = emailDraft.body;
    }
    if (demoUrl) {
      variables.demoUrl = demoUrl;
    }

    if (Object.keys(variables).length > 0) {
      await addLemlistLeadVariables(lemlistLeadId, variables);
    }

    await updateWorkflowStepStatus(step.id, WorkflowStepStatus.COMPLETED, {
      lemlistLeadId,
      campaignId,
      initialEmailVariablesSynced: includeInitialEmail,
      lemlistVariableKeys: Object.keys(variables),
    });

    const syncNote = includeInitialEmail
      ? 'with drafted email variables'
      : 'without initialEmail variables (LEMLIST_LEAD_NOTIFICATION_INCLUDE_INITIAL_EMAIL disabled)';
    await addWorkflowUpdate(
      workflowId,
      userId,
      WorkflowUpdateType.SUCCESS,
      `Lead added to Lemlist campaign (lead id: ${lemlistLeadId}) — ${syncNote}`,
      step.id
    );

    return { lemlistLeadId };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.error('Lemlist campaign step failed', {
      error: errorMessage,
      workflowId,
      leadEmail: leadData.email,
    });

    if (step) {
      await updateWorkflowStepStatus(step.id, WorkflowStepStatus.FAILED, undefined, errorMessage);
      await addWorkflowUpdate(
        workflowId,
        userId,
        WorkflowUpdateType.ERROR,
        `Lemlist: ${errorMessage}`,
        step.id
      );
    }

    return { error: errorMessage };
  }
}

/**
 * Send approval email to admins (after draft + optional Lemlist sync)
 */
export async function sendApprovalEmail(
  workflowId: string,
  userId: string,
  leadData: LeadData,
  emailDraft: { subject: string; body: string },
  stepOrder: number
) {
  const stepId = 'send-approval';
  let step;

  try {
    step = await createWorkflowStep(workflowId, {
      stepId,
      title: 'Send Approval Email',
      description: `Sending approval email to admins for ${leadData.email}`,
      order: stepOrder,
    }, userId);

    await updateWorkflowStepStatus(step.id, WorkflowStepStatus.RUNNING);
    await addWorkflowUpdate(
      workflowId,
      userId,
      WorkflowUpdateType.PROGRESS,
      `Sending approval email to admins...`,
      step.id
    );

    const adminEmails = process.env.ADMIN_EMAILS || process.env.ASKABLE_ADMIN_EMAILS;
    if (!adminEmails) {
      throw new Error('ADMIN_EMAILS or ASKABLE_ADMIN_EMAILS not configured');
    }

    const emailList = adminEmails.split(',').map(e => e.trim()).filter(Boolean);

    // Determine base URL for approval links
    // Prefer LEAD_WORKFLOW_BASE_URL, then NEXT_PUBLIC_APP_URL, then localhost (for dev)
    const baseUrl =
      process.env.LEAD_WORKFLOW_BASE_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      'http://localhost:3000';
    const approvalUrl = `${baseUrl}/api/lead-notification-workflow/approve?workflowId=${workflowId}`;
    const editUrl = `${baseUrl}/api/lead-notification-workflow/edit?workflowId=${workflowId}`;

    const {
      sendResendEmail,
      escapeHtml,
      formatEmailContent,
    } = await import('@/lib/email/resend');

    const formattedDraft = formatEmailContent(emailDraft.body);
    const draftPreviewHtml = formattedDraft.html
      .replace(/^<!DOCTYPE html>[\s\S]*?<body[^>]*>/i, '')
      .replace(/<\/body>[\s\S]*$/i, '')
      .trim();

    const approvalEmailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 800px;
      margin: 0 auto;
      padding: 20px;
    }
    .header {
      background-color: #f8f9fa;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 20px;
    }
    .email-preview {
      background-color: #ffffff;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      padding: 20px;
      margin: 20px 0;
    }
    .email-preview h3 {
      margin-top: 0;
      color: #666;
      font-size: 14px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .email-subject {
      font-weight: 600;
      font-size: 18px;
      color: #2c3e50;
      margin-bottom: 15px;
    }
    .email-body {
      color: #555;
      white-space: pre-wrap;
      line-height: 1.8;
    }
    .actions {
      margin-top: 30px;
      text-align: center;
    }
    .button {
      display: inline-block;
      padding: 12px 24px;
      margin: 0 10px;
      text-decoration: none;
      border-radius: 6px;
      font-weight: 600;
      font-size: 16px;
    }
    .button-approve {
      background-color: #28a745;
      color: white;
    }
    .button-edit {
      background-color: #007bff;
      color: white;
    }
    .lead-info {
      background-color: #f8f9fa;
      padding: 15px;
      border-radius: 8px;
      margin-bottom: 20px;
    }
    .lead-info h3 {
      margin-top: 0;
      color: #2c3e50;
    }
    .lead-info p {
      margin: 5px 0;
      color: #666;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>📧 Sales Email Approval Required</h1>
    <p>A new lead has been created and a sales email has been drafted. Please review and approve or edit.</p>
  </div>

  <div class="lead-info">
    <h3>Lead Information</h3>
    <p><strong>Name:</strong> ${escapeHtml(leadData.name || 'Not provided')}</p>
    <p><strong>Email:</strong> ${escapeHtml(leadData.email)}</p>
    <p><strong>Phone:</strong> ${escapeHtml(leadData.phoneNumber || 'Not provided')}</p>
    ${leadData.website ? `<p><strong>Website:</strong> ${escapeHtml(leadData.website)}</p>` : ''}
    ${leadData.businessName ? `<p><strong>Business:</strong> ${escapeHtml(leadData.businessName)}</p>` : ''}
    <p><strong>Workflow ID:</strong> ${escapeHtml(workflowId)}</p>
  </div>

  <div class="email-preview">
    <h3>Email Preview</h3>
    <div class="email-subject">Subject: ${escapeHtml(emailDraft.subject)}</div>
    <div class="email-body">${draftPreviewHtml}</div>
  </div>

  <div class="actions">
    <a href="${approvalUrl}" class="button button-approve">✓ Approve & Send</a>
    <a href="${editUrl}" class="button button-edit">✎ Edit Email</a>
  </div>

  <p style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0; color: #999; font-size: 12px; text-align: center;">
    This is an automated email from Askable Lead Notification Workflow.
  </p>
</body>
</html>
    `.trim();

    await sendResendEmail({
      to: emailList,
      subject: `[Approval Required] Sales Email for ${leadData.email}`,
      html: approvalEmailHtml,
      text: `
Sales Email Approval Required

Lead Information:
- Name: ${leadData.name || 'Not provided'}
- Email: ${leadData.email}
- Phone: ${leadData.phoneNumber || 'Not provided'}
${leadData.website ? `- Website: ${leadData.website}` : ''}
${leadData.businessName ? `- Business: ${leadData.businessName}` : ''}

Email Subject: ${emailDraft.subject}

Email Body:
${formattedDraft.text}

Approve: ${approvalUrl}
Edit: ${editUrl}
      `.trim(),
    });

    await updateWorkflowStepStatus(step.id, WorkflowStepStatus.COMPLETED, {
      sentTo: emailList,
    });

    // Store email draft in workflow result for approval page access
    const workflow = await getWorkflow(workflowId);
    if (workflow) {
      await updateWorkflowStatus(workflowId, workflow.status as WorkflowStatus, {
        ...((workflow.result as any) || {}),
        emailDraft,
        waitingForApproval: true,
      });
    }

    await addWorkflowUpdate(
      workflowId,
      userId,
      WorkflowUpdateType.SUCCESS,
      `Approval email sent to ${emailList.length} admin(s)`,
      step.id
    );

    return { sentTo: emailList };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.error('Error sending approval email', {
      error: errorMessage,
      workflowId,
      leadData,
    });

    if (step) {
      await updateWorkflowStepStatus(step.id, WorkflowStepStatus.FAILED, undefined, errorMessage);
      await addWorkflowUpdate(
        workflowId,
        userId,
        WorkflowUpdateType.ERROR,
        `Failed to send approval email: ${errorMessage}`,
        step.id
      );
    }

    throw error;
  }
}

/**
 * Send the approved sales email to the lead (CC sales team).
 */
export async function sendSalesEmailToLead(
  workflowId: string,
  userId: string,
  leadData: LeadData,
  emailDraft: { subject: string; body: string },
  stepOrder?: number,
  options?: { autoApproved?: boolean }
): Promise<{ sentTo: string; cc: string[] }> {
  const stepId = 'send-sales-email';
  let step: { id: string } | undefined;
  const ccEmails = getSalesCcEmails();

  try {
    if (stepOrder !== undefined) {
      step = await createWorkflowStep(
        workflowId,
        {
          stepId,
          title: options?.autoApproved ? 'Auto-send Sales Email' : 'Send Sales Email',
          description: `Sending sales email to ${leadData.email}`,
          order: stepOrder,
        },
        userId
      );

      await updateWorkflowStepStatus(step.id, WorkflowStepStatus.RUNNING);
      await addWorkflowUpdate(
        workflowId,
        userId,
        WorkflowUpdateType.PROGRESS,
        options?.autoApproved
          ? `Auto-approving and sending sales email to ${leadData.email}...`
          : `Sending sales email to ${leadData.email}...`,
        step.id
      );
    }

    const { formatEmailContent, sendResendEmail } = await import('@/lib/email/resend');
    const formattedEmail = formatEmailContent(emailDraft.body);

    await sendResendEmail({
      to: leadData.email,
      cc: ccEmails.length > 0 ? ccEmails : undefined,
      subject: emailDraft.subject,
      html: formattedEmail.html,
      text: formattedEmail.text,
    });

    await updateWorkflowStatus(workflowId, WorkflowStatus.COMPLETED, {
      emailSent: true,
      sentAt: new Date().toISOString(),
      recipient: leadData.email,
      cc: ccEmails,
      autoApproved: options?.autoApproved === true,
      emailDraft,
    });

    if (step) {
      await updateWorkflowStepStatus(step.id, WorkflowStepStatus.COMPLETED, {
        sentTo: leadData.email,
        cc: ccEmails,
        autoApproved: options?.autoApproved === true,
      });
    }

    const successMessage = options?.autoApproved
      ? `Sales email auto-approved and sent to ${leadData.email}${
          ccEmails.length > 0 ? ` (CC: ${ccEmails.join(', ')})` : ''
        }`
      : `Sales email sent to ${leadData.email}${
          ccEmails.length > 0 ? ` (CC: ${ccEmails.join(', ')})` : ''
        }`;

    await addWorkflowUpdate(
      workflowId,
      userId,
      WorkflowUpdateType.SUCCESS,
      successMessage,
      step?.id
    );

    logger.info('Sales email sent successfully', {
      workflowId,
      to: leadData.email,
      cc: ccEmails,
      autoApproved: options?.autoApproved === true,
    });

    return { sentTo: leadData.email, cc: ccEmails };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.error('Error sending sales email', {
      error: errorMessage,
      workflowId,
      leadData,
    });

    if (step) {
      await updateWorkflowStepStatus(step.id, WorkflowStepStatus.FAILED, undefined, errorMessage);
      await addWorkflowUpdate(
        workflowId,
        userId,
        WorkflowUpdateType.ERROR,
        `Failed to send sales email: ${errorMessage}`,
        step.id
      );
    }

    throw error;
  }
}
