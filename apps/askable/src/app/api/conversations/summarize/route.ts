/**
 * API Route: POST /api/conversations/summarize
 * 
 * Receives conversation transcripts from client-side agents and generates
 * conversation summaries. This endpoint is used by website agents using
 * useGeminiLive* hooks.
 * 
 * Request body:
 * - sessionId: Unique session identifier (required)
 * - agentId: Agent ID (optional)
 * - tenantId: Tenant ID (optional)
 * - visitorId: Visitor identifier (optional)
 * - visitorInfo: Visitor information object (optional)
 * - transcript: Array of conversation messages with role and content (required)
 * - duration: Conversation duration in milliseconds (optional)
 * - conversationType: Type of conversation - 'website' (default)
 * - apiKey: Google Generative AI API key (optional, will be fetched from agent config if not provided)
 * 
 * Response:
 * - success: boolean
 * - summaryId: Session ID of the stored summary
 * - message: Success message
 */

import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import {
  generateAndStoreConversationSummary,
} from '@/lib/conversation-summary';
import { getSummaryEmailOptions } from '@/lib/summary-email-options';
import { getAgentConfigBySiteId } from '@/lib/db/agentConfig';
import { ingestVoiceConversationSummaryToAgentMem, sanitizeVoiceMemUserId } from '@/lib/voice-agent-mem';

export const runtime = 'nodejs';

const logger = createLogger('conversations-summarize');

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      sessionId,
      agentId,
      tenantId,
      visitorId,
      visitorInfo,
      transcript,
      duration,
      conversationType = 'website',
      apiKey: providedApiKey,
      collectedData,
      actionsTaken,
      summaryEmailRecipient: rawSummaryEmailRecipient,
      memUserId: rawMemUserId,
    } = body;

    logger.info('📝 [Conversations] Summary generation request received', {
      sessionId,
      agentId,
      tenantId,
      hasVisitorId: !!visitorId,
      messageCount: transcript?.length || 0,
      duration,
      conversationType,
      hasProvidedApiKey: !!providedApiKey,
    });

    // Validate required parameters
    if (!sessionId) {
      return NextResponse.json(
        { error: 'sessionId is required' },
        { status: 400 }
      );
    }

    if (!transcript || !Array.isArray(transcript) || transcript.length === 0) {
      return NextResponse.json(
        { error: 'transcript is required and must be a non-empty array' },
        { status: 400 }
      );
    }
    logger.info('Transcript received', transcript);

    // Validate transcript format
    const invalidMessages = transcript.filter(
      (msg: any) =>
        !msg ||
        typeof msg.role !== 'string' ||
        !['user', 'assistant'].includes(msg.role) ||
        typeof msg.content !== 'string'
    );

    if (invalidMessages.length > 0) {
      return NextResponse.json(
        {
          error: 'Invalid transcript format. Each message must have role (user|assistant) and content (string)',
          invalidCount: invalidMessages.length,
        },
        { status: 400 }
      );
    }

    // Get API key - use provided key or fetch from agent config
    let apiKey = providedApiKey;

    if (!apiKey && agentId) {
      try {
        // Try to get agent config by agentId
        const agentConfig = await getAgentConfigBySiteId(agentId);
        // Note: AgentConfig doesn't include apiKey, so we'll need to fetch it from the agent record
        // For now, we'll rely on the environment variable fallback
        logger.debug('Agent config fetched', {
          agentId,
          tenantId,
          hasConfig: !!agentConfig,
        });
      } catch (error) {
        logger.warn('Failed to fetch agent config for API key', {
          error: error instanceof Error ? error.message : String(error),
          agentId,
          tenantId,
        });
      }
    }

    // Fallback to environment variable if still no API key
    if (!apiKey) {
      apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    }

    if (!apiKey) {
      logger.error('No API key available for summary generation', {
        sessionId,
        agentId,
        tenantId,
      });
      return NextResponse.json(
        { error: 'API key not available for summary generation' },
        { status: 500 }
      );
    }

    // Get visitor IP address from request headers
    const clientIp =
      request.headers.get('x-forwarded-for')?.split(',')[0] ||
      request.headers.get('x-real-ip') ||
      'unknown';

    // Merge visitor info with IP address
    const enhancedVisitorInfo = {
      ...visitorInfo,
      ipAddress: visitorInfo?.ipAddress || clientIp,
    };

    // Generate default agentId based on entry point if not provided
    let effectiveAgentId = agentId;
    if (!effectiveAgentId) {
      // Try to determine entry point from referrer or visitor info
      const referrer = visitorInfo?.referrer || request.headers.get('referer') || '';
      
      // Extract path from referrer URL
      let entryPoint = 'homepage'; // default
      try {
        if (referrer) {
          const referrerUrl = new URL(referrer);
          const path = referrerUrl.pathname;
          
          // Check for homepage
          if (path === '/' || path === '') {
            entryPoint = 'homepage';
          }
          // Check for customer paths: /customer/[name]
          else if (path.startsWith('/customer/')) {
            const match = path.match(/\/customer\/([^\/]+)/);
            if (match && match[1]) {
              entryPoint = `customer-${match[1]}`;
            } else {
              entryPoint = 'customer';
            }
          }
          // Check for demo paths: /demo/[name]
          else if (path.startsWith('/demo/')) {
            const match = path.match(/\/demo\/([^\/]+)/);
            if (match && match[1]) {
              entryPoint = `demo-${match[1]}`;
            } else {
              entryPoint = 'demo';
            }
          }
          // Check for chat paths: /chat/[agentId]
          else if (path.startsWith('/chat/')) {
            const match = path.match(/\/chat\/([^\/]+)/);
            if (match && match[1]) {
              entryPoint = `chat-${match[1]}`;
            } else {
              entryPoint = 'chat';
            }
          }
        }
      } catch (error) {
        logger.debug('Failed to parse referrer URL for entry point detection', {
          error: error instanceof Error ? error.message : String(error),
          referrer,
        });
      }
      
      // Generate agentId based on entry point
      effectiveAgentId = `askable-${entryPoint}-agent`;
      
      logger.info('Generated default agentId from entry point', {
        entryPoint,
        agentId: effectiveAgentId,
        referrer: referrer.substring(0, 100),
      });
    }

    // AS-WS-2-12: resolve summary email to/BCC from agent config or env
    // Playground / voice-proxy may pass summaryEmailRecipient to deliver a copy to the tester.
    const shouldSendEmail = process.env.SEND_WEBSITE_CONVERSATION_EMAILS !== 'false';
    const playgroundEmail =
      typeof rawSummaryEmailRecipient === 'string' && rawSummaryEmailRecipient.trim()
        ? rawSummaryEmailRecipient.trim()
        : '';
    const playgroundEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(playgroundEmail);
    const emailOptions = await getSummaryEmailOptions(effectiveAgentId ?? agentId);
    const emailRecipient = playgroundEmailValid ? playgroundEmail : emailOptions?.to;
    const emailBcc = playgroundEmailValid ? emailOptions?.bcc : emailOptions?.bcc;

    logger.debug('Email configuration for website conversation', {
      shouldSendEmail,
      hasEmailRecipient: !!emailRecipient,
      hasEmailBcc: !!emailBcc,
      sendWebsiteEmailsEnv: process.env.SEND_WEBSITE_CONVERSATION_EMAILS,
    });
    if (emailRecipient && !emailBcc && effectiveAgentId) {
      logger.debug('BCC not set for agent-level summary email; set ADMIN_EMAILS or ASKABLE_SUMMARY_BCC_EMAILS in this process to BCC Askable admins', {
        agentId: effectiveAgentId,
        envCheck: {
          hasAskableSummaryBcc: !!(process.env.ASKABLE_SUMMARY_BCC_EMAILS?.trim()),
          hasAdminEmails: !!(process.env.ADMIN_EMAILS?.trim()),
        },
      });
    }

    // Generate and store conversation summary
    const summary = await generateAndStoreConversationSummary(
      sessionId,
      transcript,
      apiKey,
      {
        agentId: effectiveAgentId, // Use generated agentId if original was not provided
        tenantId,
        duration,
        conversationType,
        visitorId,
        visitorInfo: enhancedVisitorInfo,
        sendEmail: shouldSendEmail && !!emailRecipient,
        emailRecipient: emailRecipient ?? undefined,
        emailBcc: emailBcc ?? undefined,
        collectedData: collectedData ?? undefined,
        actionsTaken: Array.isArray(actionsTaken) ? actionsTaken : undefined,
      }
    );

    if (!summary) {
      logger.error('Failed to generate conversation summary', {
        sessionId,
        agentId,
        tenantId,
      });
      return NextResponse.json(
        { error: 'Failed to generate conversation summary' },
        { status: 500 }
      );
    }

    logger.info('✅ [Conversations] Summary generated and stored successfully', {
      sessionId,
      agentId: effectiveAgentId,
      originalAgentId: agentId,
      tenantId,
      summaryLength: summary.summary.length,
      duration: summary.duration,
      messageCount: summary.messageCount,
      emailSent: shouldSendEmail && !!emailRecipient,
      emailBcc: !!emailBcc,
    });

    const memTenant =
      typeof tenantId === 'string' && tenantId.trim()
        ? tenantId.trim()
        : (await getAgentConfigBySiteId(effectiveAgentId ?? agentId ?? ''))?.tenantId?.trim() || '';
    const memUser =
      typeof rawMemUserId === 'string' && rawMemUserId.trim()
        ? sanitizeVoiceMemUserId(rawMemUserId)
        : '';
    if (memTenant && memUser) {
      await ingestVoiceConversationSummaryToAgentMem({
        tenantId: memTenant,
        memUserId: memUser,
        summaryText: summary.summary,
        siteId: effectiveAgentId ?? agentId ?? undefined,
        sessionId,
      });
    }

    return NextResponse.json({
      success: true,
      summaryId: summary.sessionId,
      message: 'Conversation summary generated and stored successfully',
      summary: {
        sessionId: summary.sessionId,
        summary: summary.summary,
        duration: summary.duration,
        timestamp: summary.timestamp,
        messageCount: summary.messageCount,
      },
    });
  } catch (error) {
    logger.error('❌ [Conversations] Error generating conversation summary', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });

    return NextResponse.json(
      {
        error: 'Internal server error while generating conversation summary',
        message:
          error instanceof Error ? error.message : 'Unknown error occurred',
      },
      { status: 500 }
    );
  }
}
