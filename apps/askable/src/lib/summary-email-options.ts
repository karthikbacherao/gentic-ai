/**
 * AS-WS-2-12: Resolve conversation summary email recipients (to + optional BCC).
 * When agent has summaryEmailRecipients configured: send to those, BCC to Askable admins.
 * When not: send only to Askable admins from env (backward compatible).
 */

import { getAgentConfigBySiteId } from '@/lib/db/agentConfig';

/** Askable admin emails from env (comma-separated). Used as main "to" when no agent config, or as BCC when agent has its own recipients. */
export function getAskableAdminEmails(): string {
  const v =
    process.env.ADMIN_EMAILS ||
    process.env.CALL_SUMMARY_EMAIL ||
    process.env.WEBSITE_CONVERSATION_EMAIL;
  return (v && typeof v === 'string' ? v.trim() : '') || '';
}

/** BCC addresses for summary emails when agent has its own recipients. Use ASKABLE_SUMMARY_BCC_EMAILS or fall back to Askable admin env. */
function getSummaryBccEmails(): string {
  const dedicated =
    process.env.ASKABLE_SUMMARY_BCC_EMAILS &&
    typeof process.env.ASKABLE_SUMMARY_BCC_EMAILS === 'string'
      ? process.env.ASKABLE_SUMMARY_BCC_EMAILS.trim()
      : '';
  if (dedicated) return dedicated;
  return getAskableAdminEmails();
}

export interface SummaryEmailOptions {
  to: string;
  bcc?: string;
}

/**
 * Resolve to/BCC for conversation summary emails.
 * - If agentId is provided and agent has summaryEmailRecipients: to = those, bcc = Askable admins (if any).
 * - Otherwise: to = Askable admins from env; bcc = same when ASKABLE_SUMMARY_BCC_EMAILS (or admin env) is set (for quality/debug).
 * Returns null when there is no "to" address (email should not be sent).
 */
export async function getSummaryEmailOptions(
  agentId?: string | null
): Promise<SummaryEmailOptions | null> {
  const askableAdmins = getAskableAdminEmails();
  const bccEmails = getSummaryBccEmails();

  if (agentId) {
    const agentConfig = await getAgentConfigBySiteId(agentId);
    const agentRecipients =
      agentConfig?.summaryEmailRecipients?.trim();

    if (agentRecipients) {
      return {
        to: agentRecipients,
        bcc: bccEmails || undefined,
      };
    }
  }

  if (!askableAdmins) return null;
  // Env fallback: still set bcc when BCC env is present so Askable admins get a copy for quality/debug
  return { to: askableAdmins, bcc: bccEmails || undefined };
}
