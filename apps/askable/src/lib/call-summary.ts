/**
 * Call Summarization Utilities
 * 
 * Generates call summaries using Gemini API and stores them in Redis.
 */

import { GoogleGenAI } from '@google/genai';
import { createLogger } from '@/lib/utils/logger';
import { storeCallSummary, CallSummary, normalizePhoneNumber } from '@/lib/phone';
import { sendCallSummaryEmail } from '@/lib/email';

const logger = createLogger('call-summary');

/**
 * Generate a call summary from conversation transcript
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
  try {
    if (!conversationTranscript || conversationTranscript.length === 0) {
      logger.warn('Empty conversation transcript, returning default summary');
      return 'No conversation occurred during this call.';
    }

    // Format conversation transcript
    const formattedTranscript = conversationTranscript
      .map((turn) => {
        const speaker = turn.role === 'user' ? 'Caller' : 'Agent';
        return `${speaker}: ${turn.content}`;
      })
      .join('\n\n');

    // Create summary prompt
    const summaryPrompt = `You are a call summarization assistant. Please provide a concise summary of the following phone call conversation.

Call Transcript:
${formattedTranscript}

Please provide a summary that includes:
1. Main topics discussed
2. Key points or decisions made
3. Any action items or follow-ups mentioned
4. Overall outcome or resolution
5. All data collected from the call by the agent including phone numbers, email addresses, names, etc.

Keep the summary concise (2-4 sentences) and professional but do not omit any important details.`;

    const genAI = new GoogleGenAI({ apiKey });
    
    logger.info('Generating call summary', {
      transcriptLength: conversationTranscript.length,
      transcriptChars: formattedTranscript.length,
      agentId,
    });

    const result = await genAI.models.generateContent({
      model: 'gemini-2.0-flash-exp',
      contents: summaryPrompt,
    });
    
    const summary = (result as any)?.outputText
      || (result as any)?.candidates?.[0]?.content?.parts?.map((p: any) => p?.text).filter(Boolean).join('\n')
      || 'Unable to generate summary.';

    logger.info('Call summary generated', {
      summaryLength: summary.length,
      agentId,
    });

    return summary;
  } catch (error) {
    logger.error('Error generating call summary', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      agentId,
    });
    
    // Return a fallback summary if generation fails
    return `Call summary generation failed. Call duration: ${conversationTranscript.length} exchanges.`;
  }
}

/**
 * Generate and store call summary
 * 
 * @param sessionId - Session ID of the call
 * @param phoneNumber - Phone number (From)
 * @param conversationTranscript - Array of conversation turns
 * @param apiKey - Google Generative AI API key
 * @param callDuration - Call duration in milliseconds (optional)
 * @param agentId - Agent ID used for the call (optional)
 * @param toPhoneNumber - To phone number (called number - optional)
 * @returns Stored call summary
 */
export async function generateAndStoreCallSummary(
  sessionId: string,
  phoneNumber: string,
  conversationTranscript: Array<{ role: 'user' | 'assistant'; content: string }>,
  apiKey: string,
  callDuration?: number,
  agentId?: string,
  toPhoneNumber?: string
): Promise<CallSummary | null> {
  try {
    logger.info('Starting call summary generation and storage', {
      sessionId,
      phoneNumber,
      transcriptLength: conversationTranscript.length,
      callDuration,
      agentId,
    });

    // Generate summary
    const summary = await generateCallSummary(conversationTranscript, apiKey, agentId);

    // Store summary
    await storeCallSummary(sessionId, phoneNumber, summary, callDuration, agentId, toPhoneNumber);

    const callSummary: CallSummary = {
      sessionId,
      phoneNumber,
      toPhoneNumber,
      summary,
      callDuration,
      timestamp: Date.now(),
      agentId,
    };

    logger.info('Call summary generated and stored successfully', {
      sessionId,
      phoneNumber,
      summaryLength: summary.length,
      callDuration,
      agentId,
    });

    // Automatically send email if recipient email is configured
    const recipientEmail = process.env.ADMIN_EMAILS || process.env.CALL_SUMMARY_EMAIL;
    if (recipientEmail) {
      // Send email asynchronously (don't block or fail if email fails)
      sendCallSummaryEmail(
        callSummary,
        recipientEmail,
        normalizePhoneNumber(phoneNumber) || phoneNumber,
        toPhoneNumber ? normalizePhoneNumber(toPhoneNumber) : undefined
      ).catch((emailError) => {
        logger.warn('Failed to send call summary email automatically', {
          error: emailError instanceof Error ? emailError.message : String(emailError),
          sessionId,
          recipientEmail,
          note: 'Call summary was still stored successfully',
        });
      });
      
      logger.info('Call summary email sending initiated', {
        sessionId,
        recipientEmail,
        phoneNumber,
      });
    } else {
      logger.debug('Call summary email not sent - no recipient email configured', {
        sessionId,
        note: 'Set EXOTEL_CALL_SUMMARY_EMAIL or CALL_SUMMARY_EMAIL environment variable to enable automatic emails',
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
