/**
 * POST /api/exotel/trigger-call-summary
 *
 * Triggers call summary generation and email from the HTTP/API context so that
 * summarization is not tied to the WebSocket lifecycle. Used by the Exotel
 * handler so that when the socket closes, the summary still completes.
 *
 * Request body: sessionId, phoneNumber, transcript, apiKey, and optional
 * toPhoneNumber, duration, agentId.
 */

import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import { generateAndStoreCallSummary } from '@/lib/call-summary';

export const runtime = 'nodejs';

const logger = createLogger('exotel-trigger-call-summary');

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      sessionId,
      phoneNumber,
      toPhoneNumber,
      transcript,
      apiKey,
      duration,
      agentId,
      collectedData,
      actionsTaken,
    } = body;

    if (!sessionId || !phoneNumber || !transcript || !apiKey) {
      return NextResponse.json(
        {
          error: 'sessionId, phoneNumber, transcript, and apiKey are required',
        },
        { status: 400 }
      );
    }

    if (!Array.isArray(transcript) || transcript.length === 0) {
      return NextResponse.json(
        { error: 'transcript must be a non-empty array' },
        { status: 400 }
      );
    }

    const invalid = transcript.some(
      (m: unknown) =>
        !m ||
        typeof (m as any).role !== 'string' ||
        typeof (m as any).content !== 'string'
    );
    if (invalid) {
      return NextResponse.json(
        { error: 'Each transcript message must have role and content' },
        { status: 400 }
      );
    }

    logger.info('📝 [Exotel] Trigger call summary request received', {
      sessionId,
      phoneNumber: phoneNumber?.substring?.(0, 6) + '…',
      transcriptLength: transcript.length,
      hasDuration: duration != null,
      hasAgentId: !!agentId,
    });

    const summary = await generateAndStoreCallSummary(
      sessionId,
      phoneNumber,
      transcript,
      apiKey,
      duration,
      agentId,
      toPhoneNumber,
      collectedData,
      Array.isArray(actionsTaken) ? actionsTaken : undefined
    );

    if (!summary) {
      logger.error('❌ [Exotel] Call summary generation returned null', {
        sessionId,
      });
      return NextResponse.json(
        { error: 'Failed to generate call summary' },
        { status: 500 }
      );
    }

    logger.info('✅ [Exotel] Call summary generated and stored via API', {
      sessionId,
      summaryLength: summary.summary?.length,
    });

    return NextResponse.json({
      success: true,
      sessionId,
      message: 'Call summary generated and stored successfully',
    });
  } catch (error) {
    logger.error('❌ [Exotel] Error in trigger-call-summary', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
