/**
 * Website Protocol Handler
 * 
 * Handles WebSocket connections from website clients.
 * Protocol: Custom JSON messages with audio chunks in base64.
 * 
 * This handler tracks conversation transcripts and generates summaries
 * when conversations end, similar to Exotel phone call summaries.
 */

import WebSocket from 'ws';
import { createLogger, formatToolCallArgsForLog } from '@/lib/utils/logger';
import { SessionInfo } from './types';
import {
  createGeminiConnection,
  GeminiConnection,
  type GeminiFunctionCall,
  type GeminiFunctionResponse,
} from './gemini-connection';
import { WebsiteIncomingMessage } from './types';
import { generateAndStoreConversationSummary } from '@/lib/conversation-summary';
import { handleEcommerceToolCall } from '@/lib/ecommerce/tool-handlers';
import {
  getDisplayUrlIntentFromToolResponse,
  getSafeUrlDomainForLog,
} from '../intent-messages';

const logger = createLogger('website-protocol');

export async function handleWebsiteConnection(
  clientWs: WebSocket,
  session: SessionInfo
): Promise<void> {
  logger.debug('Handling website protocol connection', {
    sessionId: session.sessionId,
    siteId: session.siteId,
  });

  let geminiConnection: GeminiConnection | null = null;
  
  // Conversation tracking for summary generation
  const conversationTranscript: Array<{ role: 'user' | 'assistant'; content: string }> = [];
  const startTimestamp = Date.now();
  let summaryGenerated = false;
  /** Collected lead/customer data from send_collected_data tool (when agent has collectDataEnabled). */
  let collectedData: Record<string, unknown> | null = null;

  // Buffer for user input chunks (transcriptions come in chunks, need to combine on turnComplete)
  let userInputBuffer = '';
  let lastTrackedUserInput = '';
  
  // Extract visitor info from WebSocket request if available
  const visitorInfo = {
    ipAddress: (clientWs as any).socket?.remoteAddress || undefined,
    userAgent: (clientWs as any).upgradeReq?.headers?.['user-agent'] || undefined,
    referrer: (clientWs as any).upgradeReq?.headers?.referer || undefined,
  };
  
  // Generate visitor ID from available info
  const visitorId = visitorInfo.ipAddress 
    ? `visitor_${visitorInfo.ipAddress.replace(/:/g, '_')}_${Date.now()}`
    : `visitor_${session.sessionId}`;

  // Helper function to trigger summary generation
  const triggerSummaryGeneration = () => {
    if (summaryGenerated) {
      return; // Already generated
    }
    
    summaryGenerated = true;
    const duration = Date.now() - startTimestamp;
    
    // Check if email should be sent (similar to Exotel - use env vars)
    const shouldSendEmail = process.env.SEND_WEBSITE_CONVERSATION_EMAILS !== 'false';
    const emailRecipient = process.env.ADMIN_EMAILS || process.env.WEBSITE_CONVERSATION_EMAIL || process.env.CALL_SUMMARY_EMAIL;
    
    logger.info('📝 [Website] Starting conversation summary generation', {
      sessionId: session.sessionId,
      transcriptLength: conversationTranscript.length,
      duration,
      agentId: session.siteId,
      willSendEmail: shouldSendEmail && !!emailRecipient,
      transcriptPreview: conversationTranscript.slice(0, 2).map(m => ({ role: m.role, contentLength: m.content.length })),
    });
    
    // Generate summary asynchronously (don't block)
    generateAndStoreConversationSummary(
      session.sessionId,
      conversationTranscript,
      session.apiKey,
      {
        agentId: session.siteId,
        duration,
        conversationType: 'website',
        visitorId,
        visitorInfo,
        sendEmail: shouldSendEmail && !!emailRecipient,
        emailRecipient: emailRecipient || undefined,
        collectedData: collectedData ?? undefined,
      }
    )
      .then((summary) => {
        if (summary) {
          logger.info('✅ [Website] Conversation summary generated and stored successfully', {
            sessionId: session.sessionId,
            summaryLength: summary.summary.length,
            duration: summary.duration,
            messageCount: summary.messageCount,
          });
        } else {
          logger.warn('⚠️ [Website] Conversation summary generation returned null', {
            sessionId: session.sessionId,
          });
        }
      })
      .catch((error) => {
        logger.error('❌ [Website] Failed to generate conversation summary', {
          error: error instanceof Error ? error.message : String(error),
          stack: error instanceof Error ? error.stack : undefined,
          sessionId: session.sessionId,
        });
      });
  };

  // Create Gemini connection
  geminiConnection = createGeminiConnection(session, {
    onAudioReceived: (audioData: string, mimeType: string) => {
      // Forward audio to website client
      const audioMessage = {
        type: 'audio',
        data: audioData,
        mimeType: mimeType || 'audio/pcm',
      };
      
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(audioMessage));
        logger.debug('Audio forwarded to website client');
      }
    },
    onTextReceived: (text: string) => {
      // Track assistant responses for conversation summary
      if (text && text.trim()) {
        conversationTranscript.push({
          role: 'assistant',
          content: text.trim(),
        });
        logger.info('📝 [Website] Added assistant message to transcript', {
          sessionId: session.sessionId,
          textLength: text.length,
          textPreview: text.substring(0, 100),
          transcriptLength: conversationTranscript.length,
        });
      } else {
        logger.debug('⚠️ [Website] onTextReceived called with empty text', {
          sessionId: session.sessionId,
          text: text,
          textType: typeof text,
        });
      }
      
      // Forward text to website client (optional)
      const textMessage = {
        type: 'text',
        text: text,
      };
      
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(textMessage));
      }
    },
    onUserInput: (text: string) => {
      // Buffer user input chunks - accumulate until turnComplete
      // Transcriptions come in chunks as the user speaks (e.g., " got", " me a", " little")
      if (text && text.trim()) {
        userInputBuffer += text;
        logger.debug('📝 [Website] Buffered user input chunk', {
          sessionId: session.sessionId,
          chunk: text,
          bufferLength: userInputBuffer.length,
          bufferPreview: userInputBuffer.substring(0, 100),
        });
      }
    },
    onTurnComplete: () => {
      // When turn completes, add the complete buffered user input to transcript
      if (userInputBuffer.trim()) {
        const completeUserInput = userInputBuffer.trim();
        
        // Only add if it's different from the last tracked input (avoid duplicates)
        if (completeUserInput !== lastTrackedUserInput) {
          conversationTranscript.push({
            role: 'user',
            content: completeUserInput,
          });
          logger.info('📝 [Website] Added complete user message to transcript (turnComplete)', {
            sessionId: session.sessionId,
            textLength: completeUserInput.length,
            textPreview: completeUserInput.substring(0, 100),
            transcriptLength: conversationTranscript.length,
          });
          lastTrackedUserInput = completeUserInput;
        } else {
          logger.debug('⚠️ [Website] Skipping duplicate user input', {
            sessionId: session.sessionId,
            textPreview: completeUserInput.substring(0, 50),
          });
        }
        
        // Clear buffer after processing
        userInputBuffer = '';
      }
    },
    onInterrupted: () => {
      // Notify client of interruption
      const interruptMessage = {
        type: 'interrupted',
        stopAudio: true,
      };
      
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(interruptMessage));
      }
    },
    onError: (error: Error) => {
      logger.error('Gemini connection error:', error);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({
          type: 'error',
          message: 'Connection to AI service failed',
        }));
        clientWs.close();
      }
    },
    onToolCall: async (functionCalls: GeminiFunctionCall[]): Promise<GeminiFunctionResponse[]> => {
      logger.info('🔧 [Website] Tool call execution started', {
        sessionId: session.sessionId,
        count: functionCalls.length,
        toolNames: functionCalls.map((fc) => fc.name),
      });
      const responses: GeminiFunctionResponse[] = [];
      for (const fc of functionCalls) {
        const argsKeys = fc.args && typeof fc.args === 'object' ? Object.keys(fc.args) : [];
        const argsValues = formatToolCallArgsForLog(
          fc.args && typeof fc.args === 'object' ? (fc.args as Record<string, unknown>) : undefined
        );
        logger.debug('🔧 [Website] Executing tool', {
          sessionId: session.sessionId,
          toolCallId: fc.id,
          toolName: fc.name,
          argsKeys,
          argsValues,
        });
        if (fc.name === 'send_collected_data' && fc.args) {
          collectedData = { ...(collectedData ?? {}), ...fc.args } as Record<string, unknown>;
          const storedValues = formatToolCallArgsForLog(collectedData);
          logger.info('📋 [Website] send_collected_data executed: collected data stored', {
            sessionId: session.sessionId,
            keys: Object.keys(collectedData),
            argsValues: storedValues,
            otherDataLength: typeof collectedData.otherData === 'string' ? collectedData.otherData.length : undefined,
          });
          responses.push({ id: fc.id, name: fc.name, response: { success: true } });
        } else if (session.enableEcommerce && session.eCommerceConfig?.shopifyUrl) {
          // Handle e-commerce tools
          const ecommerceResponse = await handleEcommerceToolCall(fc, {
            sessionId: session.sessionId,
            tenantId: session.siteId, // Using siteId as tenantId
            userId: 'system', // TODO: Get actual userId from session/agent config
            shopifyUrl: session.eCommerceConfig.shopifyUrl,
            storefrontAccessToken: process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN, // Optional: only needed for product search
          });
          if (ecommerceResponse) {
            responses.push(ecommerceResponse);
            const allowedOrigins = session.eCommerceConfig?.shopifyUrl
              ? [session.eCommerceConfig.shopifyUrl]
              : [];
            const intentMessage = getDisplayUrlIntentFromToolResponse(
              fc.name,
              ecommerceResponse.response as Record<string, unknown>,
              { allowedOrigins }
            );
            if (intentMessage && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify(intentMessage));
              logger.info('🔗 [Website] Sent display-url intent to client', {
                sessionId: session.sessionId,
                intent: 'display-url',
                actionLabel: intentMessage.payload.actionLabel,
                domain: getSafeUrlDomainForLog(intentMessage.payload.url),
              });
            }
          } else {
            logger.warn('🔧 [Website] E-commerce tool call returned null', {
              sessionId: session.sessionId,
              toolName: fc.name,
            });
            responses.push({
              id: fc.id,
              name: fc.name,
              response: { success: false, error: 'E-commerce tool handler returned null' },
            });
          }
        } else {
          logger.warn('🔧 [Website] Tool not supported', {
            sessionId: session.sessionId,
            toolName: fc.name,
            toolCallId: fc.id,
          });
          responses.push({
            id: fc.id,
            name: fc.name,
            response: { success: false, error: 'Unknown or unsupported tool' },
          });
        }
      }
      logger.info('🔧 [Website] Tool call execution completed', {
        sessionId: session.sessionId,
        responseCount: responses.length,
        results: responses.map((r) => ({ name: r.name, success: (r.response as any)?.success === true })),
      });
      return responses;
    },
    onClose: () => {
      logger.debug('Gemini connection closed');
      
      // Generate conversation summary when connection closes (if not already generated)
      if (!summaryGenerated && conversationTranscript.length > 0 && session.apiKey) {
        triggerSummaryGeneration();
      }
      
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.close();
      }
    },
  });

  // Handle messages from website client
  clientWs.on('message', (data: WebSocket.Data) => {
    try {
      const rawData = data.toString();
      const message: WebsiteIncomingMessage = JSON.parse(rawData);
      
      logger.debug('Received website message', {
        type: message.type,
        hasAudio: 'audio' in message && !!message.audio,
      });
      
      if (message.type === 'audio' && message.audio) {
        // Website sends audio in 16kHz PCM format (already correct for Gemini)
        geminiConnection?.sendAudio(message.audio, 16000);
      } else if (message.type === 'audioStreamEnd') {
        // audioStreamEnd indicates the user finished speaking (end of audio chunk)
        // This triggers Gemini to respond, but doesn't mean the conversation is over
        geminiConnection?.sendAudioStreamEnd();
      }
    } catch (error) {
      logger.error('Error handling website message:', error);
    }
  });

  clientWs.on('close', () => {
    logger.info('Website client disconnected', {
      sessionId: session.sessionId,
      transcriptLength: conversationTranscript.length,
      summaryGenerated,
      hasApiKey: !!session.apiKey,
    });
    
    // Generate conversation summary when client disconnects (if not already generated)
    if (!summaryGenerated && conversationTranscript.length > 0 && session.apiKey) {
      summaryGenerated = true;
      const duration = Date.now() - startTimestamp;
      
      // Check if email should be sent (similar to Exotel - use env vars)
      const shouldSendEmail = process.env.SEND_WEBSITE_CONVERSATION_EMAILS !== 'false';
      const emailRecipient = process.env.ADMIN_EMAILS || process.env.WEBSITE_CONVERSATION_EMAIL || process.env.CALL_SUMMARY_EMAIL;
      
      logger.info('📝 [Website] Starting conversation summary generation', {
        sessionId: session.sessionId,
        transcriptLength: conversationTranscript.length,
        duration,
        agentId: session.siteId,
        willSendEmail: shouldSendEmail && !!emailRecipient,
        transcriptPreview: conversationTranscript.slice(0, 2).map(m => ({ role: m.role, contentLength: m.content.length })),
      });
      
      // Generate summary asynchronously (don't block connection close)
      generateAndStoreConversationSummary(
        session.sessionId,
        conversationTranscript,
        session.apiKey,
        {
          agentId: session.siteId,
          duration,
          conversationType: 'website',
          visitorId,
          visitorInfo,
          sendEmail: shouldSendEmail && !!emailRecipient,
          emailRecipient: emailRecipient || undefined,
          collectedData: collectedData ?? undefined,
        }
      )
        .then((summary) => {
          if (summary) {
            logger.info('✅ [Website] Conversation summary generated and stored successfully', {
              sessionId: session.sessionId,
              summaryLength: summary.summary.length,
              duration: summary.duration,
              messageCount: summary.messageCount,
            });
          } else {
            logger.warn('⚠️ [Website] Conversation summary generation returned null', {
              sessionId: session.sessionId,
            });
          }
        })
        .catch((error) => {
          logger.error('❌ [Website] Failed to generate conversation summary on close', {
            error: error instanceof Error ? error.message : String(error),
            stack: error instanceof Error ? error.stack : undefined,
            sessionId: session.sessionId,
          });
        });
    } else {
      // Log why summary wasn't generated
      logger.debug('⚠️ [Website] Conversation summary not generated', {
        sessionId: session.sessionId,
        reason: !summaryGenerated ? 'already generated' : conversationTranscript.length === 0 ? 'empty transcript' : !session.apiKey ? 'no API key' : 'unknown',
        transcriptLength: conversationTranscript.length,
        hasApiKey: !!session.apiKey,
        summaryGenerated,
      });
    }
    
    geminiConnection?.close();
  });

  clientWs.on('error', (error) => {
    logger.error('Website client WebSocket error:', error);
    
    // Generate conversation summary on error if we have conversation data
    if (!summaryGenerated && conversationTranscript.length > 0 && session.apiKey) {
      summaryGenerated = true;
      const duration = Date.now() - startTimestamp;
      
      // Check if email should be sent (similar to Exotel - use env vars)
      const shouldSendEmail = process.env.SEND_WEBSITE_CONVERSATION_EMAILS !== 'false';
      const emailRecipient = process.env.ADMIN_EMAILS || process.env.WEBSITE_CONVERSATION_EMAIL || process.env.CALL_SUMMARY_EMAIL;
      
      generateAndStoreConversationSummary(
        session.sessionId,
        conversationTranscript,
        session.apiKey,
        {
          agentId: session.siteId,
          duration,
          conversationType: 'website',
          visitorId,
          visitorInfo,
          sendEmail: shouldSendEmail && !!emailRecipient,
          emailRecipient: emailRecipient || undefined,
          collectedData: collectedData ?? undefined,
        }
      ).catch((error) => {
        logger.error('Failed to generate conversation summary on error', {
          error: error instanceof Error ? error.message : String(error),
          sessionId: session.sessionId,
        });
      });
      
      logger.info('📝 [Website] Conversation summary generation initiated on error', {
        sessionId: session.sessionId,
        transcriptLength: conversationTranscript.length,
        duration,
        willSendEmail: shouldSendEmail && !!emailRecipient,
      });
    }
    
    geminiConnection?.close();
  });
}

