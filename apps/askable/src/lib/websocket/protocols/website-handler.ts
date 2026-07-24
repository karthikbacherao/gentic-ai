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
import { getSummaryEmailOptions } from '@/lib/summary-email-options';
import { handleEcommerceToolCall } from '@/lib/ecommerce/tool-handlers';
import { handleWorkflowToolCall, isWorkflowToolName } from '@/lib/workflow/execute-workflow-tool-call';
import {
  getDisplayUrlIntentFromToolResponse,
  getSafeUrlDomainForLog,
  buildFormFieldUpdateIntent,
  buildFormSubmitIntent,
} from '../intent-messages';
import { runInitiateSalesCallbackWorkflow } from '@/lib/workflow/sales-handoff';
import { PERF } from '@/lib/perf/perf-instrumentation';
import { ingestVoiceConversationSummaryToAgentMem, sanitizeVoiceMemUserId } from '@/lib/voice-agent-mem';

const logger = createLogger('website-protocol');

/** Mirror playground system additions from voice-proxy.js for the TypeScript website path. */
function withPlaygroundSystemPrompt(session: SessionInfo): SessionInfo {
  if (!session.isPlaygroundSession) return session;
  const lines: string[] = [
    '[Playground mode] You are running in the Askable website voice playground (askable-ws / voice-proxy.js). Telephony agents (Exotel/Twilio) are not in scope here; the same controls may be extended to phone sessions later.',
  ];
  if (session.playgroundAgentKind) {
    lines.push(
      `Agent use case: ${session.playgroundAgentKind}. Adopt tone and priorities that fit this scenario.`,
    );
  }
  if (session.playgroundAgentVersionLabel) {
    lines.push(`Build / version label: ${session.playgroundAgentVersionLabel}.`);
  }
  if (session.playgroundAgentIdLabel) {
    lines.push(`Session agent id label: ${session.playgroundAgentIdLabel}.`);
  }
  if (session.playgroundVoiceGender) {
    lines.push(
      `Voice gender persona: ${session.playgroundVoiceGender}. Keep self-reference consistent with this persona.`,
    );
  }
  if (session.playgroundVoiceStyle) {
    lines.push(`Delivery style: ${session.playgroundVoiceStyle}.`);
  }
  if (session.playgroundMultilingual) {
    lines.push(
      'Multilingual: the user may switch languages; respond in their language and code-switch naturally when helpful.',
    );
  }
  const td = session.playgroundThinkingDepth || 'balanced';
  if (td === 'brief') {
    lines.push('Thinking: keep responses concise with minimal preamble.');
  } else if (td === 'thorough') {
    lines.push(
      'Thinking: consider edge cases and accuracy before answering; keep speech natural and avoid overly long monologues.',
    );
  } else {
    lines.push('Thinking: balance correctness with conversational pace.');
  }
  return {
    ...session,
    systemPrompt: `${session.systemPrompt}\n\n${lines.join('\n')}`,
  };
}

export async function handleWebsiteConnection(
  clientWs: WebSocket,
  session: SessionInfo
): Promise<void> {
  logger.debug('Handling website protocol connection', {
    sessionId: session.sessionId,
    siteId: session.siteId,
  });

  let geminiConnection: GeminiConnection | null = null;
  let turnIngressAt: number | null = null;
  
  // Conversation tracking for summary generation
  const conversationTranscript: Array<{ role: 'user' | 'assistant'; content: string }> = [];
  const startTimestamp = Date.now();
  let summaryGenerated = false;
  /** Hard cap for website agent sessions: 10 minutes. */
  const MAX_WEBSITE_SESSION_DURATION_MS = 10 * 60 * 1000;
  let maxSessionTimeout: NodeJS.Timeout | null = null;
  /** Collected lead/customer data from send_collected_data tool (when agent has collectDataEnabled). */
  let collectedData: Record<string, unknown> | null = null;
  /** AS-W-2-6: Workflow/actions taken (e.g. sales callback initiated) for summary. */
  const actionsTaken: string[] = [];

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

  // Helper to run summary generation (async; use void when not awaiting)
  const triggerSummaryGeneration = async () => {
    if (summaryGenerated) {
      return;
    }
    summaryGenerated = true;
    const duration = Date.now() - startTimestamp;

    const shouldSendEmail = process.env.SEND_WEBSITE_CONVERSATION_EMAILS !== 'false';
    const emailOptions = await getSummaryEmailOptions(session.siteId);
    const playgroundEmail = session.playgroundSummaryEmail?.trim() || '';
    const playgroundEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(playgroundEmail);
    const emailRecipient = playgroundEmailValid ? playgroundEmail : emailOptions?.to;
    const emailBcc = emailOptions?.bcc;

    logger.info('📝 [Website] Starting conversation summary generation', {
      sessionId: session.sessionId,
      transcriptLength: conversationTranscript.length,
      duration,
      agentId: session.siteId,
      willSendEmail: shouldSendEmail && !!emailRecipient,
      hasEmailBcc: !!emailBcc,
      transcriptPreview: conversationTranscript.slice(0, 2).map(m => ({ role: m.role, contentLength: m.content.length })),
    });

        try {
      const summary = await generateAndStoreConversationSummary(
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
          emailRecipient: emailRecipient ?? undefined,
          emailBcc: emailBcc ?? undefined,
          collectedData: collectedData ?? undefined,
          actionsTaken: actionsTaken.length ? actionsTaken : undefined,
        }
      );
      if (summary) {
        logger.info('✅ [Website] Conversation summary generated and stored successfully', {
          sessionId: session.sessionId,
          summaryLength: summary.summary.length,
          duration: summary.duration,
          messageCount: summary.messageCount,
        });
        const tid = session.tenantId?.trim();
        if (tid && session.fingerprint) {
          await ingestVoiceConversationSummaryToAgentMem({
            tenantId: tid,
            memUserId: sanitizeVoiceMemUserId(session.fingerprint),
            summaryText: summary.summary,
            siteId: session.siteId,
            sessionId: session.sessionId,
          });
        }
      } else {
        logger.warn('⚠️ [Website] Conversation summary generation returned null', {
          sessionId: session.sessionId,
        });
      }
    } catch (error) {
      logger.error('❌ [Website] Failed to generate conversation summary', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        sessionId: session.sessionId,
      });
    }
  };

  // Create Gemini connection
  geminiConnection = createGeminiConnection(withPlaygroundSystemPrompt(session), {
    onAudioReceived: (audioData: string, mimeType: string) => {
      if (turnIngressAt != null) {
        PERF.measure('website.upstream.model.first_response.ms', 'end', {
          sessionId: session.sessionId,
          siteId: session.siteId,
        });
        turnIngressAt = null;
      }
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
          // Store live lead for real-time leads panel (AS-WS-2-8)
          const { storeLiveLeadData } = await import('@/lib/conversation-summary');
          await storeLiveLeadData(session.siteId, session.sessionId, collectedData).catch((err) =>
            logger.warn('Failed to store live lead', { error: err?.message })
          );
          responses.push({ id: fc.id, name: fc.name, response: { success: true } });
        } else if (fc.name === 'request_sales_callback' && session.enableHandoff && session.handoffConfig?.handoffPhoneNumbers?.length && fc.args) {
          const args = fc.args as { phone?: string; name?: string };
          const rawPhone = typeof args.phone === 'string' ? args.phone.trim() : '';
          if (!rawPhone) {
            responses.push({ id: fc.id, name: fc.name, response: { success: false, error: 'Phone number is required' } });
          } else {
            try {
              const { formatPhoneToE164 } = await import('@/lib/phone');
              const customerPhone = formatPhoneToE164(rawPhone) || rawPhone;
              const salesPhoneRaw = session.handoffConfig!.handoffPhoneNumbers![0];
              const salesPhone = formatPhoneToE164(salesPhoneRaw) || salesPhoneRaw;
              const { actionDescription } = await runInitiateSalesCallbackWorkflow({
                customerPhone,
                salesPhone,
                tenantId: session.siteId,
                userId: 'system',
                handoffConfig: session.handoffConfig,
                context: { name: args.name, sessionId: session.sessionId, agentId: session.siteId },
              });
              actionsTaken.push(actionDescription);
              logger.info('📞 [Website] request_sales_callback executed: sales callback initiated', {
                sessionId: session.sessionId,
                customerPhone: customerPhone.substring(0, 6) + '…',
                salesPhone: salesPhone.substring(0, 6) + '…',
              });
              responses.push({ id: fc.id, name: fc.name, response: { success: true, message: 'Callback initiated. The customer will receive a call shortly.' } });
            } catch (err) {
              logger.error('📞 [Website] request_sales_callback failed', {
                error: err instanceof Error ? err.message : String(err),
                sessionId: session.sessionId,
              });
              responses.push({ id: fc.id, name: fc.name, response: { success: false, error: err instanceof Error ? err.message : 'Failed to initiate callback' } });
            }
          }
        } else if (fc.name === 'update_form_field' && session.formFields?.length && fc.args) {
          // AS-WIDGET-2-8: Voice form – send form_field_update intent so widget can fill the form live
          const args = fc.args as { fieldName?: string; value?: string };
          const fieldName = typeof args.fieldName === 'string' ? args.fieldName.trim() : '';
          const value = args.value != null ? String(args.value) : '';
          const allowedNames = new Set(session.formFields.map((f) => f.name));
          if (fieldName && allowedNames.has(fieldName)) {
            const intentMessage = buildFormFieldUpdateIntent(fieldName, value);
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify(intentMessage));
              logger.info('📋 [Website] Sent form_field_update intent to client', {
                sessionId: session.sessionId,
                fieldName,
                valueLength: value.length,
              });
            }
            responses.push({ id: fc.id, name: fc.name, response: { success: true } });
          } else {
            responses.push({
              id: fc.id,
              name: fc.name,
              response: { success: false, error: 'Invalid or unknown field name for this form' },
            });
          }
        } else if (fc.name === 'submit_form' && session.formFields?.length) {
          const intentMessage = buildFormSubmitIntent();
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify(intentMessage));
            logger.info('📋 [Website] Sent form_submit intent to client', { sessionId: session.sessionId });
          }
          responses.push({ id: fc.id, name: fc.name, response: { success: true } });
        } else if (
          session.enableWorkflowTools &&
          session.tenantId &&
          isWorkflowToolName(fc.name)
        ) {
          const workflowResponse = await handleWorkflowToolCall(fc, {
            sessionId: session.sessionId,
            tenantId: session.tenantId,
            agentId: session.siteId,
            userId: session.fingerprint,
          });
          if (workflowResponse) {
            responses.push(workflowResponse);
          }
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

      if (maxSessionTimeout) {
        clearTimeout(maxSessionTimeout);
        maxSessionTimeout = null;
      }

      if (!summaryGenerated && conversationTranscript.length > 0 && session.apiKey) {
        void triggerSummaryGeneration();
      }

      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.close();
      }
    },
  });

  // Enforce maximum website session duration (hard cap at 10 minutes)
  maxSessionTimeout = setTimeout(() => {
    const duration = Date.now() - startTimestamp;
    logger.warn('⏰ [Website] Maximum session duration exceeded - terminating session', {
      sessionId: session.sessionId,
      siteId: session.siteId,
      durationMs: duration,
      maxDurationMs: MAX_WEBSITE_SESSION_DURATION_MS,
    });

    const endMessage = {
      type: 'session_ended',
      reason: 'Maximum session duration reached (10 minutes).',
    };

    if (clientWs.readyState === WebSocket.OPEN) {
      try {
        clientWs.send(JSON.stringify(endMessage));
      } catch (error) {
        logger.error('❌ [Website] Failed to send session_ended message to client', {
          error: error instanceof Error ? error.message : String(error),
          sessionId: session.sessionId,
        });
      }
      clientWs.close();
    }

    // Close Gemini connection and trigger summary if needed
    if (geminiConnection) {
      try {
        geminiConnection.close();
      } catch (error) {
        logger.error('❌ [Website] Error while closing Gemini connection after max duration', {
          error: error instanceof Error ? error.message : String(error),
          sessionId: session.sessionId,
        });
      }
    }

    if (!summaryGenerated && conversationTranscript.length > 0 && session.apiKey) {
      void triggerSummaryGeneration();
    }
  }, MAX_WEBSITE_SESSION_DURATION_MS);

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
        if (turnIngressAt == null) {
          turnIngressAt = Date.now();
          PERF.measure('website.turn_ingress_l2', 'start', {
            sessionId: session.sessionId,
            siteId: session.siteId,
          });
          PERF.measure('website.upstream.model.first_response.ms', 'start', {
            sessionId: session.sessionId,
            siteId: session.siteId,
          });
        }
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
    if (maxSessionTimeout) {
      clearTimeout(maxSessionTimeout);
      maxSessionTimeout = null;
    }
    
    if (!summaryGenerated && conversationTranscript.length > 0 && session.apiKey) {
      void triggerSummaryGeneration();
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
    if (maxSessionTimeout) {
      clearTimeout(maxSessionTimeout);
      maxSessionTimeout = null;
    }
    
    if (!summaryGenerated && conversationTranscript.length > 0 && session.apiKey) {
      void triggerSummaryGeneration();
    }
    
    geminiConnection?.close();
  });
}

