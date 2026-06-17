/**
 * Resend email utilities for transactional sends (lead notification workflow).
 */

import { createLogger } from '@/lib/utils/logger';

const logger = createLogger('resend-email');

const RESEND_API = 'https://api.resend.com/emails';
const DEFAULT_RESEND_FROM_EMAIL = 'sales@notifications.gentic.in';
const DEFAULT_RESEND_FROM_NAME = 'Askable by Gentic AI';
const DEFAULT_RESEND_REPLY_TO = 'sales@askable.gentic.in';

const EMAIL_BODY_STYLE =
  'font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; line-height: 1.6; color: #333333; font-size: 15px;';
const EMAIL_PARAGRAPH_STYLE = 'margin: 0 0 16px 0;';
const EMAIL_LINK_STYLE = 'color: #007bff; text-decoration: underline;';

/** Escape HTML for use in email body. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** True when the string looks like HTML markup rather than plain text. */
export function looksLikeHtml(value: string): boolean {
  return /<\/?[a-z][\s\S]*>/i.test(value);
}

/** Normalize line endings for email plain-text parts. */
export function normalizePlainTextEmail(text: string): string {
  return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
}

/**
 * Convert HTML email drafts to plain text while keeping paragraph and line breaks.
 */
export function htmlToPlainTextEmail(html: string): string {
  let text = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>\s*/gi, '\n\n')
    .replace(/<p[^>]*>/gi, '')
    .replace(/<\/(div|h[1-6]|li|tr)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, url, label) => {
      const cleanLabel = label.replace(/<[^>]*>/g, '').trim();
      if (!cleanLabel || cleanLabel === url) return url;
      return `${cleanLabel} (${url})`;
    })
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");

  text = normalizePlainTextEmail(text);
  text = text.replace(/\n{3,}/g, '\n\n');
  return text;
}

/**
 * Normalize AI-drafted email bodies to plain text with reliable line breaks.
 */
export function normalizeDraftEmailBody(body: string): string {
  const trimmed = body.trim();
  if (!trimmed) return '';

  const plain = looksLikeHtml(trimmed) ? htmlToPlainTextEmail(trimmed) : trimmed;
  return normalizePlainTextEmail(plain);
}

export const DEFAULT_ASKABLE_DEMO_URL = 'https://askable.gentic.in';

/** Canonical demo CTA line used in lead notification sales emails. */
export function buildAskableDemoCtaLine(
  url: string = DEFAULT_ASKABLE_DEMO_URL
): string {
  return `See a demo of Askable - ${url}`;
}

const ORPHANED_CTA_PATTERNS = [
  /schedule a demo here/gi,
  /you can schedule a demo here:?/gi,
  /^schedule a demo\.?$/gim,
];

function removeStandaloneUrlLines(text: string, url: string): string {
  return text
    .split('\n')
    .filter((line) => line.trim() !== url)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Ensure the email body contains the canonical demo CTA with a visible URL.
 * Repairs drafts where HTML links were reduced to label-only text.
 */
export function ensureEmailCtaLine(
  body: string,
  ctaLine: string,
  url: string
): string {
  let text = normalizeDraftEmailBody(body);

  for (const pattern of ORPHANED_CTA_PATTERNS) {
    text = text.replace(pattern, '').trim();
  }
  text = text.replace(/\n{3,}/g, '\n\n');

  if (text.includes(ctaLine)) {
    return text;
  }

  const signaturePattern =
    /\n(best regards|warm regards|kind regards|regards|thanks|thank you|sincerely)[,\s]*\n/i;
  const match = text.match(signaturePattern);

  if (match?.index !== undefined) {
    const before = text.slice(0, match.index).trimEnd();
    const after = text.slice(match.index).trimStart();
    text = `${before}\n\n${ctaLine}\n\n${after}`;
  } else {
    text = `${text}\n\n${ctaLine}`.trim();
  }

  return removeStandaloneUrlLines(text, url);
}

/** Linkify http(s) URLs in a single line of already-escaped HTML. */
function linkifyEscapedLine(line: string): string {
  const urlRegex = /(https?:\/\/[^\s<]+)/g;
  let result = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = urlRegex.exec(line)) !== null) {
    result += line.slice(lastIndex, match.index);
    const url = match[1];
    result += `<a href="${url}" style="${EMAIL_LINK_STYLE}">${url}</a>`;
    lastIndex = match.index + url.length;
  }

  result += line.slice(lastIndex);
  return result;
}

function formatPlainTextLine(line: string): string {
  const escaped = escapeHtml(line);
  return linkifyEscapedLine(escaped);
}

/**
 * Convert plain-text email content to email-client-safe HTML.
 * Uses <p> and <br> instead of CSS white-space (stripped by most clients).
 */
export function plainTextToHtmlBody(text: string): string {
  const normalized = normalizePlainTextEmail(text);
  if (!normalized) return '';

  const paragraphs = normalized.split(/\n\n+/);

  return paragraphs
    .map((paragraph) => {
      const lines = paragraph.split('\n').map(formatPlainTextLine).join('<br>\n');
      return `<p style="${EMAIL_PARAGRAPH_STYLE} ${EMAIL_BODY_STYLE}">${lines}</p>`;
    })
    .join('\n');
}

/** Wrap inner HTML in a minimal email document shell. */
export function wrapHtmlEmailDocument(bodyHtml: string): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
</head>
<body style="margin: 0; padding: 20px; ${EMAIL_BODY_STYLE}">
${bodyHtml}
</body>
</html>`;
}

/**
 * Build HTML + plain-text parts from email body content.
 * Plain-text drafts are converted to HTML; existing HTML is normalized first.
 */
export function formatEmailContent(body: string): { html: string; text: string } {
  const text = normalizeDraftEmailBody(body);
  const innerHtml = plainTextToHtmlBody(text);

  return {
    html: wrapHtmlEmailDocument(innerHtml),
    text,
  };
}

function normalizeRecipients(value?: string | string[]): string[] | undefined {
  if (!value) return undefined;
  const list = (Array.isArray(value) ? value : [value])
    .map((entry) => entry.trim())
    .filter(Boolean);
  return list.length > 0 ? list : undefined;
}

export interface SendResendEmailOptions {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  cc?: string | string[];
  bcc?: string | string[];
}

/**
 * Send email via Resend API.
 */
export async function sendResendEmail(
  options: SendResendEmailOptions
): Promise<{ id?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('RESEND_API_KEY not configured');
  }

  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_RESEND_FROM_EMAIL;
  const fromName =
    process.env.RESEND_FROM_NAME?.trim() || DEFAULT_RESEND_FROM_NAME;
  const from = `${fromName} <${fromEmail}>`;
  const replyTo =
    process.env.RESEND_REPLY_TO?.trim() || DEFAULT_RESEND_REPLY_TO;

  const to = normalizeRecipients(options.to);
  if (!to?.length) {
    throw new Error('Recipient email address is required');
  }

  const cc = normalizeRecipients(options.cc);
  const bcc = normalizeRecipients(options.bcc);

  const payload: Record<string, unknown> = {
    from,
    to,
    subject: options.subject,
    reply_to: replyTo,
  };

  if (options.html) {
    payload.html = options.html;
  }
  if (options.text) {
    payload.text = options.text;
  }
  if (cc) {
    payload.cc = cc;
  }
  if (bcc) {
    payload.bcc = bcc;
  }

  if (!payload.html && !payload.text) {
    throw new Error('Either html or text content is required');
  }

  logger.info('Sending email via Resend', {
    to,
    cc,
    bcc,
    from,
    replyTo,
    subject: options.subject,
  });

  const response = await fetch(RESEND_API, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      `Resend send failed (${response.status}): ${JSON.stringify(body).slice(0, 500)}`
    );
  }

  const messageId = typeof body.id === 'string' ? body.id : undefined;

  logger.info('Email sent via Resend', {
    to,
    messageId,
  });

  return { id: messageId };
}
