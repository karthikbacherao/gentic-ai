/**
 * Conversation Summary Utilities
 * 
 * Generic conversation summarization library that works for both phone calls (Exotel)
 * and website agent conversations. Provides functions to generate, store, and retrieve
 * conversation summaries regardless of the conversation source.
 * 
 * This module is designed to be protocol-agnostic and can be used by:
 * - Exotel phone call agents
 * - Website voice agents (demo, customer, homepage)
 * - Any other conversation-based agent implementation
 */

import { GoogleGenAI } from '@google/genai';
import { createLogger } from '@/lib/utils/logger';
import redis from '@/lib/redis';
import { normalizePhoneNumber } from '@/lib/phone';
import { sendCallSummaryEmail } from '@/lib/email';

const logger = createLogger('conversation-summary');

/**
 * Conversation summary data structure
 * 
 * Supports both phone calls (with phone numbers) and website conversations
 * (with visitor identifiers like IP, user agent, etc.)
 */
export interface ConversationSummary {
  sessionId: string;
  summary: string;
  duration?: number; // Duration in milliseconds
  timestamp: number;
  agentId?: string;
  tenantId?: string;
  
  // Phone call specific fields (optional)
  phoneNumber?: string; // From phone number (caller)
  toPhoneNumber?: string; // To phone number (called number)
  
  // Website agent specific fields (optional)
  visitorId?: string; // Visitor identifier (IP, user ID, etc.)
  visitorInfo?: {
    ipAddress?: string;
    userAgent?: string;
    referrer?: string;
    location?: string;
  };
  
  // Conversation metadata
  conversationType: 'phone' | 'website' | 'other';
  messageCount?: number; // Number of conversation turns
  /** AS-W-2-6: Workflow/actions taken during the session (e.g. "Sales callback initiated via Exotel"). */
  actionsTaken?: string[];
}

/**
 * Generate a conversation summary from transcript
 * 
 * Uses Google Gemini API to generate a concise summary of the conversation.
 * The summary includes main topics, key points, action items, and collected data.
 * 
 * @param conversationTranscript - Array of conversation turns (user and assistant messages)
 * @param apiKey - Google Generative AI API key
 * @param agentId - Agent ID used for the conversation (optional)
 * @param conversationType - Type of conversation: 'phone', 'website', or 'other' (default: 'website')
 * @param collectedData - Lead/customer data from send_collected_data tool (optional)
 * @returns Generated summary text
 */
export async function generateConversationSummary(
  conversationTranscript: Array<{ role: 'user' | 'assistant'; content: string }>,
  apiKey: string,
  agentId?: string,
  conversationType: 'phone' | 'website' | 'other' = 'website',
  collectedData?: Record<string, unknown>,
  actionsTaken?: string[]
): Promise<string> {
  try {
    if (!conversationTranscript || conversationTranscript.length === 0) {
      logger.warn('Empty conversation transcript, returning default summary');
      return 'No conversation occurred during this session.';
    }

    // Format conversation transcript
    const formattedTranscript = conversationTranscript
      .map((turn) => {
        const speaker = turn.role === 'user' 
          ? (conversationType === 'phone' ? 'Caller' : 'Visitor') 
          : 'Agent';
        return `${speaker}: ${turn.content}`;
      })
      .join('\n\n');

    // Create context-aware summary prompt based on conversation type
    const conversationContext = conversationType === 'phone' 
      ? 'phone call conversation'
      : 'website conversation';
    
    const collectedDataBlock =
      collectedData && Object.keys(collectedData).length > 0
        ? `\n\nData collected by the agent (include this in the "data collected" section):\n${JSON.stringify(collectedData, null, 2)}`
        : '';

    const actionsTakenBlock =
      actionsTaken && actionsTaken.length > 0
        ? `\n\nActions/workflows executed during this session (include in summary and call details):\n${actionsTaken.map((a) => `- ${a}`).join('\n')}`
        : '';

    const summaryPrompt = `You are a conversation summarization assistant. Please provide a concise summary of the following ${conversationContext}.

Conversation Transcript:
${formattedTranscript}${collectedDataBlock}${actionsTakenBlock}

Please provide a summary that includes:
1. Main topics discussed
2. Key points or decisions made
3. Any action items or follow-ups mentioned
4. Overall outcome or resolution
5. All data collected from the conversation by the agent including phone numbers, email addresses, names, preferences, etc.
6. For downstream memory: explicitly list **concrete user facts** (who/what/when) and **user preferences** (likes, wants, needs, avoids) in short declarative phrases where the transcript supports them.

Create a summary section and a call details section. The summary must be concise (2-4 sentences) and call details section must be one or two paragraphs. 
The summary should be professional but do not omit any important details. The call details section should be more detailed and include all the
 important details including the following sections separated by new lines:
  - detailed conversational summary in one or two paragraphs,
  - action items, 
  - follow-ups, 
  - resolution: was the agent able to resolve the user's query? If not, why not? If yes, what was the resolution?
  - sentiment of the conversation (positive, negative, neutral) and noting any emotional states or feelings expressed by the user or the agent, 
  - data collected from the conversation by the agent including phone numbers, email addresses, names, preferences, etc.
  - any actions or workflows executed (e.g. callback initiated, transfer to human agent).
`;

    const genAI = new GoogleGenAI({ apiKey });
    
    logger.info('Generating conversation summary', {
      transcriptLength: conversationTranscript.length,
      transcriptChars: formattedTranscript.length,
      agentId,
      conversationType,
    });

    const result = await genAI.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: summaryPrompt,
    });
    
    const summary = (result as any)?.outputText
      || (result as any)?.candidates?.[0]?.content?.parts?.map((p: any) => p?.text).filter(Boolean).join('\n')
      || 'Unable to generate summary.';

    logger.info('Conversation summary generated', {
      summaryLength: summary.length,
      agentId,
      conversationType,
    });

    return summary;
  } catch (error) {
    logger.error('Error generating conversation summary', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      agentId,
      conversationType,
    });
    
    // Return a fallback summary if generation fails
    return `Conversation summary generation failed. Conversation had ${conversationTranscript.length} exchanges.`;
  }
}

/**
 * Store conversation summary in Redis
 * 
 * Stores the summary with multiple keys for efficient lookup:
 * - By session ID (primary key)
 * - By phone number (if phone conversation)
 * - By visitor ID (if website conversation)
 * 
 * @param summary - Conversation summary data
 * @returns Promise that resolves when stored
 */
export async function storeConversationSummary(
  summary: ConversationSummary
): Promise<void> {
  try {
    if (!summary.sessionId || !summary.sessionId.trim()) {
      throw new Error('Session ID is required');
    }
    
    if (!summary.summary || !summary.summary.trim()) {
      throw new Error('Summary is required');
    }
    
    // Normalize phone numbers if present
    const normalizedPhone = summary.phoneNumber 
      ? normalizePhoneNumber(summary.phoneNumber) 
      : undefined;
    const normalizedToPhone = summary.toPhoneNumber 
      ? normalizePhoneNumber(summary.toPhoneNumber) 
      : undefined;
    
    // Create normalized summary object
    const normalizedSummary: ConversationSummary = {
      ...summary,
      phoneNumber: normalizedPhone,
      toPhoneNumber: normalizedToPhone,
      summary: summary.summary.trim(),
      sessionId: summary.sessionId.trim(),
      agentId: summary.agentId?.trim(),
      tenantId: summary.tenantId?.trim(),
    };
    
    // Store with session ID as primary key
    const sessionKey = `conversation:summary:${summary.sessionId}`;
    await redis.set(sessionKey, JSON.stringify(normalizedSummary), 'EX', 86400 * 7); // 7 days expiry
    
    // Store with phone number for lookup (if phone conversation)
    if (normalizedPhone) {
      const phoneKey = `conversation:summary:phone:${normalizedPhone}:${summary.sessionId}`;
      await redis.set(phoneKey, JSON.stringify(normalizedSummary), 'EX', 86400 * 7);
    }
    
    // Store with visitor ID for lookup (if website conversation)
    if (summary.visitorId) {
      const visitorKey = `conversation:summary:visitor:${summary.visitorId}:${summary.sessionId}`;
      await redis.set(visitorKey, JSON.stringify(normalizedSummary), 'EX', 86400 * 7);
    }
    
    // Store with agent ID for lookup (if provided)
    if (summary.agentId) {
      const agentKey = `conversation:summary:agent:${summary.agentId}:${summary.sessionId}`;
      await redis.set(agentKey, JSON.stringify(normalizedSummary), 'EX', 86400 * 7);
    }
    
    logger.info('Conversation summary stored', {
      sessionId: summary.sessionId,
      conversationType: summary.conversationType,
      hasPhoneNumber: !!normalizedPhone,
      hasVisitorId: !!summary.visitorId,
      summaryLength: summary.summary.length,
      duration: summary.duration,
      agentId: summary.agentId,
    });
  } catch (error) {
    logger.error('Error storing conversation summary', {
      error: error instanceof Error ? error.message : String(error),
      sessionId: summary.sessionId,
      conversationType: summary.conversationType,
    });
    throw error;
  }
}

/**
 * Get conversation summary by session ID
 *
 * @param sessionId - Session ID of the conversation
 * @returns Conversation summary if found, null otherwise
 */
export async function getConversationSummaryBySessionId(
  sessionId: string
): Promise<ConversationSummary | null> {
  try {
    if (!sessionId) {
      return null;
    }

    const sessionKey = `conversation:summary:${sessionId}`;
    const summary = await redis.get(sessionKey);

    if (summary) {
      return JSON.parse(summary) as ConversationSummary;
    }

    return null;
  } catch (error) {
    logger.error('Error getting conversation summary by session ID', {
      error: error instanceof Error ? error.message : String(error),
      sessionId,
    });
    return null;
  }
}

/**
 * List recent conversation summaries for an agent (AS-WS-2-8 leads panel).
 * Uses Redis SCAN on keys conversation:summary:agent:{agentId}:*
 *
 * @param agentId - Agent ID
 * @param limit - Max number to return (default 50)
 * @returns Summaries sorted by timestamp descending
 */
export async function getConversationSummariesByAgentId(
  agentId: string,
  limit: number = 50
): Promise<ConversationSummary[]> {
  try {
    if (!agentId || !agentId.trim()) {
      return [];
    }
    const pattern = `conversation:summary:agent:${agentId.trim()}:*`;
    const keys: string[] = [];
    let cursor = '0';
    do {
      const [nextCursor, batch] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
      cursor = typeof nextCursor === 'string' ? nextCursor : String(nextCursor);
      if (Array.isArray(batch)) keys.push(...batch);
    } while (cursor !== '0');

    if (keys.length === 0) return [];

    const values = (await redis.mget(keys)) as (string | null)[];
    const summaries: ConversationSummary[] = [];
    for (let i = 0; i < (values?.length ?? 0); i++) {
      const raw = values?.[i];
      if (raw) {
        try {
          summaries.push(JSON.parse(raw) as ConversationSummary);
        } catch {
          // skip invalid json
        }
      }
    }
    summaries.sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0));
    return summaries.slice(0, limit);
  } catch (error) {
    logger.error('Error listing conversation summaries by agent', {
      error: error instanceof Error ? error.message : String(error),
      agentId,
    });
    return [];
  }
}

/** Live lead entry (in-progress conversation with collected data from send_collected_data). */
export interface LiveLeadEntry {
  sessionId: string;
  collectedData: Record<string, unknown>;
  timestamp: number;
  _live?: true;
}

/**
 * List in-progress (live) leads for an agent (AS-WS-2-8).
 * Keys: conversation:live:agent:{agentId}:{sessionId}, written when send_collected_data is called.
 */
export async function getLiveLeadsByAgentId(agentId: string, limit: number = 30): Promise<LiveLeadEntry[]> {
  try {
    if (!agentId?.trim()) return [];
    const pattern = `conversation:live:agent:${agentId.trim()}:*`;
    const keys: string[] = [];
    let cursor = '0';
    do {
      const [nextCursor, batch] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 50);
      cursor = typeof nextCursor === 'string' ? nextCursor : String(nextCursor);
      if (Array.isArray(batch)) keys.push(...batch);
    } while (cursor !== '0');

    if (keys.length === 0) return [];

    const values = (await redis.mget(keys)) as (string | null)[];
    const results: LiveLeadEntry[] = [];
    for (let i = 0; i < (values?.length ?? 0); i++) {
      const raw = values?.[i];
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as { sessionId?: string; collectedData?: Record<string, unknown>; timestamp?: number };
          if (parsed.sessionId) {
            results.push({
              sessionId: parsed.sessionId,
              collectedData: parsed.collectedData ?? {},
              timestamp: parsed.timestamp ?? 0,
              _live: true,
            });
          }
        } catch {
          // skip invalid
        }
      }
    }
    results.sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0));
    return results.slice(0, limit);
  } catch (error) {
    logger.error('Error listing live leads by agent', {
      error: error instanceof Error ? error.message : String(error),
      agentId,
    });
    return [];
  }
}

/**
 * Redis key for live multimodal chat session metadata (text-primary sessions).
 * Pattern: conversation:live:chat:agent:{agentId}:{sessionId}
 */
export function getLiveChatConversationKey(agentId: string, sessionId: string): string {
  return `conversation:live:chat:agent:${agentId.trim()}:${sessionId.trim()}`;
}

/**
 * Store live chat session marker when a multimodal text session starts or updates.
 */
export async function storeLiveChatSessionMarker(
  agentId: string,
  sessionId: string,
  metadata: Record<string, unknown> = {},
): Promise<void> {
  try {
    if (!agentId?.trim() || !sessionId?.trim()) return;
    const key = getLiveChatConversationKey(agentId, sessionId);
    await redis.set(
      key,
      JSON.stringify({
        sessionId: sessionId.trim(),
        agentId: agentId.trim(),
        qualifier: 'live-api-multimodal',
        timestamp: Date.now(),
        ...metadata,
      }),
      'EX',
      3600,
    );
  } catch (error) {
    logger.warn('Failed to store live chat session marker', {
      error: error instanceof Error ? error.message : String(error),
      agentId,
      sessionId,
    });
  }
}

/**
 * Store live lead data when send_collected_data is called (so leads panel can show real-time data).
 * Call from voice-proxy or website-handler when tool is executed.
 */
export async function storeLiveLeadData(
  agentId: string,
  sessionId: string,
  collectedData: Record<string, unknown>
): Promise<void> {
  try {
    if (!agentId?.trim() || !sessionId?.trim()) return;
    const normalizedAgentId = agentId.trim();
    const normalizedSessionId = sessionId.trim();
    const key = `conversation:live:agent:${normalizedAgentId}:${normalizedSessionId}`;
    await redis.set(
      key,
      JSON.stringify({ sessionId: normalizedSessionId, collectedData, timestamp: Date.now() }),
      'EX',
      3600
    );
  } catch (error) {
    logger.warn('Failed to store live lead data', {
      error: error instanceof Error ? error.message : String(error),
      agentId,
      sessionId,
    });
  }
}

/**
 * Generate and store conversation summary
 * 
 * This is a convenience function that generates a summary from a transcript
 * and stores it in Redis. It handles the full workflow of summary generation.
 * 
 * @param sessionId - Session ID of the conversation
 * @param conversationTranscript - Array of conversation turns
 * @param apiKey - Google Generative AI API key
 * @param options - Additional options for summary generation and storage
 * @returns Stored conversation summary
 */
export async function generateAndStoreConversationSummary(
  sessionId: string,
  conversationTranscript: Array<{ role: 'user' | 'assistant'; content: string }>,
  apiKey: string,
  options: {
    agentId?: string;
    tenantId?: string;
    duration?: number;
    conversationType?: 'phone' | 'website' | 'other';
    phoneNumber?: string;
    toPhoneNumber?: string;
    visitorId?: string;
    visitorInfo?: {
      ipAddress?: string;
      userAgent?: string;
      referrer?: string;
      location?: string;
    };
    sendEmail?: boolean; // Whether to automatically send email notification
    emailRecipient?: string; // Email address(es) to send summary to (comma-separated)
    emailBcc?: string; // Optional BCC (e.g. Askable admins for debugging when using agent-level to)
    collectedData?: Record<string, unknown>; // Lead/customer data from send_collected_data tool
    actionsTaken?: string[]; // AS-W-2-6: Workflow/actions executed (e.g. "Sales callback initiated via Exotel")
  } = {}
): Promise<ConversationSummary | null> {
  try {
    const {
      agentId,
      tenantId,
      duration,
      conversationType = 'website',
      phoneNumber,
      toPhoneNumber,
      visitorId,
      visitorInfo,
      sendEmail = false,
      emailRecipient,
      emailBcc,
      collectedData,
      actionsTaken,
    } = options;

    logger.info('Starting conversation summary generation and storage', {
      sessionId,
      transcriptLength: conversationTranscript.length,
      duration,
      agentId,
      conversationType,
      hasPhoneNumber: !!phoneNumber,
      hasVisitorId: !!visitorId,
    });

    // Generate summary (include collected data and actionsTaken in prompt)
    const summaryText = await generateConversationSummary(
      conversationTranscript,
      apiKey,
      agentId,
      conversationType,
      collectedData,
      actionsTaken
    );

    // Create summary object
    const conversationSummary: ConversationSummary = {
      sessionId,
      summary: summaryText,
      duration,
      timestamp: Date.now(),
      agentId,
      tenantId,
      phoneNumber,
      toPhoneNumber,
      visitorId,
      visitorInfo,
      conversationType,
      messageCount: conversationTranscript.length,
      actionsTaken,
    };

    // Store summary
    await storeConversationSummary(conversationSummary);

    logger.info('Conversation summary generated and stored successfully', {
      sessionId,
      summaryLength: summaryText.length,
      duration,
      agentId,
      conversationType,
    });

    // Automatically send email if configured
    if (sendEmail && emailRecipient) {
      // For phone conversations, use the existing email function
      if (conversationType === 'phone' && phoneNumber) {
        const normalizedPhone = normalizePhoneNumber(phoneNumber);
        const normalizedToPhone = toPhoneNumber ? normalizePhoneNumber(toPhoneNumber) : undefined;
        
        // Convert to CallSummary format for email (backward compatibility)
        const callSummary = {
          sessionId,
          phoneNumber: normalizedPhone || phoneNumber,
          toPhoneNumber: normalizedToPhone,
          summary: summaryText,
          callDuration: duration,
          timestamp: Date.now(),
          agentId,
        };
        
        sendCallSummaryEmail(
          callSummary,
          emailRecipient,
          normalizedPhone || phoneNumber,
          normalizedToPhone,
          collectedData,
          emailBcc
        ).catch((emailError) => {
          logger.warn('Failed to send conversation summary email', {
            error: emailError instanceof Error ? emailError.message : String(emailError),
            sessionId,
            emailRecipient,
            note: 'Summary was still stored successfully',
          });
        });
      } else {
        // For website conversations, send email using generic email function
        const { sendEmail } = await import('@/lib/email');
        
        // Ensure agentId is defined (should be provided, but handle undefined case)
        const emailAgentId = agentId || 'unknown-agent';
        
        const durationText = duration 
          ? `${Math.floor(duration / 60000)}m ${Math.floor((duration % 60000) / 1000)}s`
          : 'N/A';
        
        const emailTimestamp = conversationSummary.timestamp;
        const emailMessageCount = conversationSummary.messageCount || conversationTranscript.length;
        const emailSummaryText = conversationSummary.summary;
        
        const subject = `Website Conversation Summary${emailAgentId ? ` - ${emailAgentId}` : ''}`;
        
        const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
    }
    .header {
      background-color: #f8f9fa;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 20px;
    }
    .header h1 {
      margin: 0 0 10px 0;
      color: #2c3e50;
      font-size: 24px;
    }
    .details {
      background-color: #ffffff;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      padding: 20px;
      margin-bottom: 20px;
    }
    .details-row {
      display: flex;
      justify-content: space-between;
      padding: 10px 0;
      border-bottom: 1px solid #f0f0f0;
    }
    .details-row:last-child {
      border-bottom: none;
    }
    .details-label {
      font-weight: 600;
      color: #666;
      min-width: 120px;
    }
    .details-value {
      color: #333;
      text-align: right;
      flex: 1;
      font-family: monospace;
      font-size: 12px;
    }
    .summary {
      background-color: #f8f9fa;
      border-left: 4px solid #007bff;
      padding: 20px;
      border-radius: 8px;
      margin-top: 20px;
    }
    .summary h2 {
      margin: 0 0 15px 0;
      color: #2c3e50;
      font-size: 20px;
    }
    .summary-content {
      color: #555;
      white-space: pre-wrap;
      line-height: 1.8;
    }
    .footer {
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #e0e0e0;
      color: #999;
      font-size: 12px;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>💬 Website Conversation Summary</h1>
    <p style="margin: 0; color: #666;">Askable Voice Agent Report</p>
  </div>

  <div class="details">
    ${emailAgentId ? `
    <div class="details-row">
      <span class="details-label">Agent ID:</span>
      <span class="details-value">${emailAgentId}</span>
    </div>
    ` : ''}
    ${tenantId ? `
    <div class="details-row">
      <span class="details-label">Tenant ID:</span>
      <span class="details-value">${tenantId}</span>
    </div>
    ` : ''}
    ${visitorId ? `
    <div class="details-row">
      <span class="details-label">Visitor ID:</span>
      <span class="details-value">${visitorId}</span>
    </div>
    ` : ''}
    <div class="details-row">
      <span class="details-label">Conversation Date:</span>
      <span class="details-value">${new Date(emailTimestamp).toLocaleString()}</span>
    </div>
    <div class="details-row">
      <span class="details-label">Duration:</span>
      <span class="details-value">${durationText}</span>
    </div>
    <div class="details-row">
      <span class="details-label">Message Count:</span>
      <span class="details-value">${emailMessageCount || 'N/A'}</span>
    </div>
    <div class="details-row">
      <span class="details-label">Session ID:</span>
      <span class="details-value">${sessionId}</span>
    </div>
  </div>

  <div class="summary">
    <h2>Summary</h2>
    <div class="summary-content">${emailSummaryText.replace(/\n/g, '<br>')}</div>
  </div>
  ${collectedData && Object.keys(collectedData).length > 0 ? `
  <div class="summary" style="margin-top: 20px;">
    <h2>Data collected</h2>
    <div class="details">
      ${Object.entries(collectedData)
        .map(
          ([k, v]) =>
            `<div class="details-row">
        <span class="details-label">${k}:</span>
        <span class="details-value">${v != null ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : ''}</span>
      </div>`
        )
        .join('')}
    </div>
  </div>
  ` : ''}

  <div class="footer">
    <p>This is an automated email from Askable Website Agent Integration.</p>
    <p>Generated at ${new Date().toISOString()}</p>
  </div>
</body>
</html>
        `.trim();
        
        const textContent = `
WEBSITE CONVERSATION SUMMARY
============================

${emailAgentId ? `Agent ID: ${emailAgentId}\n` : ''}${tenantId ? `Tenant ID: ${tenantId}\n` : ''}${visitorId ? `Visitor ID: ${visitorId}\n` : ''}Conversation Date: ${new Date(emailTimestamp).toLocaleString()}
Duration: ${durationText}
Message Count: ${emailMessageCount || 'N/A'}
Session ID: ${sessionId}

SUMMARY
-------
${emailSummaryText}
${collectedData && Object.keys(collectedData).length > 0 ? `

DATA COLLECTED
--------------
${Object.entries(collectedData)
  .map(([k, v]) => `${k}: ${v != null ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : ''}`)
  .join('\n')}
` : ''}

---
This is an automated email from Askable Website Agent Integration.
Generated at ${new Date().toISOString()}
        `.trim();
        
        sendEmail({
          to: emailRecipient,
          bcc: emailBcc ? (emailBcc.includes(',') ? emailBcc.split(',').map((e) => e.trim()).filter(Boolean) : [emailBcc.trim()]) : undefined,
          subject,
          html: htmlContent,
          text: textContent,
        }).catch((emailError) => {
          logger.warn('Failed to send website conversation summary email', {
            error: emailError instanceof Error ? emailError.message : String(emailError),
            sessionId,
            emailRecipient,
            note: 'Summary was still stored successfully',
          });
        });
      }
    } else if (sendEmail && !emailRecipient) {
      // Check for environment variable fallback
      const recipientEmail = process.env.ADMIN_EMAILS || process.env.CALL_SUMMARY_EMAIL;
      if (recipientEmail && conversationType === 'phone' && phoneNumber) {
        const normalizedPhone = normalizePhoneNumber(phoneNumber);
        const normalizedToPhone = toPhoneNumber ? normalizePhoneNumber(toPhoneNumber) : undefined;
        
        const callSummary = {
          sessionId,
          phoneNumber: normalizedPhone || phoneNumber,
          toPhoneNumber: normalizedToPhone,
          summary: summaryText,
          callDuration: duration,
          timestamp: Date.now(),
          agentId,
        };
        
        sendCallSummaryEmail(
          callSummary,
          recipientEmail,
          normalizedPhone || phoneNumber,
          normalizedToPhone,
          collectedData
        ).catch((emailError) => {
          logger.warn('Failed to send conversation summary email automatically', {
            error: emailError instanceof Error ? emailError.message : String(emailError),
            sessionId,
            recipientEmail,
            note: 'Summary was still stored successfully',
          });
        });
      }
    }

    return conversationSummary;
  } catch (error) {
    logger.error('Error generating and storing conversation summary', {
      error: error instanceof Error ? error.message : String(error),
      sessionId,
      agentId: options.agentId,
      conversationType: options.conversationType || 'website',
    });
    return null;
  }
}
