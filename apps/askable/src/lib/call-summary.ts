/**
 * Call Summarization Utilities (Exotel Phone Calls)
 * 
 * This module provides phone call-specific summary functions that wrap the
 * shared conversation summary functionality. It maintains backward compatibility
 * with existing Exotel call summary code while using the unified conversation
 * summary module under the hood.
 * 
 * For website agent summaries, use the conversation-summary module directly.
 */

import { createLogger } from '@/lib/utils/logger';
import { CallSummary, normalizePhoneNumber } from '@/lib/phone';
import {
  generateConversationSummary,
  generateAndStoreConversationSummary,
  ConversationSummary,
} from '@/lib/conversation-summary';
import { sendCallSummaryEmail } from '@/lib/email';
import { getSummaryEmailOptions } from '@/lib/summary-email-options';

const logger = createLogger('call-summary');

/**
 * Generate a call summary from conversation transcript
 * 
 * This function wraps the shared generateConversationSummary function
 * with phone call-specific defaults.
 * 
 * @param conversationTranscript - Array of conversation turns (user and assistant messages)
 * @param apiKey - Google Generative AI API key
 * @param agentId - Agent ID used for the call (optional)
 * @returns Generated summary text
 */
export async function generateCallSummary(
  conversationTranscript: Array<{ role: 'user' | 'assistant'; content: string }>,
  apiKey: string,
  agentId?: string
): Promise<string> {
  // Use shared conversation summary generation
  // Note: parameter order is (transcript, apiKey, agentId?, conversationType?)
  return generateConversationSummary(
    conversationTranscript,
    apiKey,
    agentId,
    'phone'
  );
}

/**
 * Generate and store call summary
 * 
 * This function wraps the shared generateAndStoreConversationSummary function
 * with phone call-specific parameters and maintains backward compatibility
 * with the CallSummary interface.
 * 
 * @param sessionId - Session ID of the call
 * @param phoneNumber - Phone number (From)
 * @param conversationTranscript - Array of conversation turns
 * @param apiKey - Google Generative AI API key
 * @param callDuration - Call duration in milliseconds (optional)
 * @param agentId - Agent ID used for the call (optional)
 * @param toPhoneNumber - To phone number (called number - optional)
 * @param collectedData - Lead/customer data from send_collected_data tool (optional)
 * @param actionsTaken - AS-W-2-6: Workflow/actions executed (e.g. "Sales callback initiated via Exotel") (optional)
 * @returns Stored call summary (CallSummary format for backward compatibility)
 */
export async function generateAndStoreCallSummary(
  sessionId: string,
  phoneNumber: string,
  conversationTranscript: Array<{ role: 'user' | 'assistant'; content: string }>,
  apiKey: string,
  callDuration?: number,
  agentId?: string,
  toPhoneNumber?: string,
  collectedData?: Record<string, unknown>,
  actionsTaken?: string[]
): Promise<CallSummary | null> {
  try {
    logger.info('Starting call summary generation and storage', {
      sessionId,
      phoneNumber,
      transcriptLength: conversationTranscript.length,
      callDuration,
      agentId,
      hasActionsTaken: !!actionsTaken?.length,
    });

    // Normalize phone numbers
    const normalizedPhoneNumber = normalizePhoneNumber(phoneNumber) || phoneNumber;
    const normalizedToPhoneNumber = toPhoneNumber ? normalizePhoneNumber(toPhoneNumber) : undefined;

    // Use shared conversation summary generation
    const conversationSummary = await generateAndStoreConversationSummary(
      sessionId,
      conversationTranscript,
      apiKey,
      {
        agentId,
        duration: callDuration,
        conversationType: 'phone',
        phoneNumber: normalizedPhoneNumber,
        toPhoneNumber: normalizedToPhoneNumber,
        sendEmail: false, // We'll handle email separately for backward compatibility
        collectedData,
        actionsTaken,
      }
    );

    if (!conversationSummary) {
      return null;
    }

    // Convert to CallSummary format for backward compatibility
    const callSummary: CallSummary = {
      sessionId: conversationSummary.sessionId,
      phoneNumber: normalizedPhoneNumber,
      toPhoneNumber: normalizedToPhoneNumber,
      summary: conversationSummary.summary,
      callDuration: conversationSummary.duration,
      timestamp: conversationSummary.timestamp,
      agentId: conversationSummary.agentId,
    };

    logger.info('Call summary generated and stored successfully', {
      sessionId,
      phoneNumber: normalizedPhoneNumber,
      summaryLength: callSummary.summary.length,
      callDuration,
      agentId,
    });

    // AS-WS-2-12: resolve to/BCC from agent config or env
    const emailOptions = await getSummaryEmailOptions(agentId);
    if (emailOptions?.to) {
      sendCallSummaryEmail(
        callSummary,
        emailOptions.to,
        normalizedPhoneNumber,
        normalizedToPhoneNumber,
        collectedData,
        emailOptions.bcc
      ).catch((emailError) => {
        logger.warn('Failed to send call summary email automatically', {
          error: emailError instanceof Error ? emailError.message : String(emailError),
          sessionId,
          to: emailOptions.to,
          note: 'Call summary was still stored successfully',
        });
      });
      logger.info('Call summary email sending initiated', {
        sessionId,
        to: emailOptions.to,
        hasBcc: !!emailOptions.bcc,
        phoneNumber: normalizedPhoneNumber,
      });
    } else {
      logger.debug('Call summary email not sent - no recipient email configured', {
        sessionId,
        note: 'Set ADMIN_EMAILS, CALL_SUMMARY_EMAIL or agent summaryEmailRecipients to enable automatic emails',
      });
    }

    return callSummary;
  } catch (error) {
    logger.error('Error generating and storing call summary', {
      error: error instanceof Error ? error.message : String(error),
      sessionId,
      phoneNumber,
      agentId,
    });
    return null;
  }
}
