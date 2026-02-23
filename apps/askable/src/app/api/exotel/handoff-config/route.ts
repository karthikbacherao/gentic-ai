/**
 * GET /api/exotel/handoff-config (AS-W-2-6)
 *
 * Session-outcome based: returns exoML XML for sales handoff or empty Response.
 * - When session handoffData.outcome === 'no_handoff': returns <Response></Response> (no transfer).
 * - Otherwise: returns <Response><Dial><Number plain_whisper="...">+number</Number></Dial></Response>.
 * Requires sessionId or callSid to resolve session outcome; if no session or outcome is handoff/undefined, returns Dial exoML.
 *
 * Query: siteId (or agentId), sessionId (or callSid) for session outcome. format=json returns JSON instead of exoML.
 */

import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import { getAgentConfigBySiteId } from '@/lib/db/agentConfig';
import { getSession } from '@/lib/websocket/session-storage';

export const runtime = 'nodejs';

const logger = createLogger('exotel-handoff-config');

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildWhisperText(handoffSummary?: string, qualifyingResults?: Record<string, string>): string {
  const parts: string[] = [];
  if (handoffSummary && handoffSummary.trim()) {
    parts.push(`Summary: ${handoffSummary.trim()}`);
  }
  if (qualifyingResults && Object.keys(qualifyingResults).length > 0) {
    const qList = Object.entries(qualifyingResults)
      .map(([k, v]) => `${k}: ${v}`)
      .join('; ');
    parts.push(`Qualifying answers: ${qList}`);
  }
  if (parts.length === 0) return 'Incoming transfer from the Voicebot.';
  return `New sales lead from Voicebot. ${parts.join(' ')}`;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId') ?? searchParams.get('session_id');
    const callSid = searchParams.get('callSid') ?? searchParams.get('call_sid');
    const siteId = searchParams.get('siteId') ?? searchParams.get('agentId');
    const format = searchParams.get('format') ?? 'exoml';

    if (!siteId) {
      return NextResponse.json(
        { error: 'siteId or agentId is required' },
        { status: 400 }
      );
    }

    const agentConfig = await getAgentConfigBySiteId(siteId);
    if (!agentConfig) {
      return NextResponse.json(
        { error: 'Agent not found or inactive' },
        { status: 404 }
      );
    }

    if (!agentConfig.enableHandoff) {
      return NextResponse.json(
        { error: 'Handoff not enabled for this agent' },
        { status: 400 }
      );
    }

    const phoneNumbers = agentConfig.handoffConfig?.handoffPhoneNumbers;
    if (!phoneNumbers?.length) {
      return NextResponse.json(
        { error: 'No handoff phone numbers configured for this agent' },
        { status: 400 }
      );
    }
    const handoffNumber = phoneNumbers[0];

    let handoffSummary: string | undefined;
    let qualifyingResults: Record<string, string> | undefined;
    let outcome: 'handoff' | 'no_handoff' | undefined;

    const lookupId = sessionId ?? callSid;
    if (lookupId) {
      const session = await getSession(lookupId);
      if (session?.handoffData) {
        handoffSummary = session.handoffData.handoffSummary;
        qualifyingResults = session.handoffData.qualifyingResults;
        outcome = session.handoffData.outcome;
      }
    }

    // Session outcome: if agent decided not to hand off, return empty Response (no transfer)
    if (outcome === 'no_handoff') {
      const emptyExoML = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
    </Response>
`;
      logger.info('Handoff config: no handoff (session outcome)', {
        siteId,
        sessionId: lookupId ?? null,
      });
      return new NextResponse(emptyExoML, {
        status: 200,
        headers: { 'Content-Type': 'application/xml; charset=utf-8' },
      });
    }

    const whisperText = buildWhisperText(handoffSummary, qualifyingResults);

    if (format === 'json') {
      const response = {
        http_code: 200,
        response: {
          data: {
            agent_transfer_message: { text: whisperText },
            handoff_number: handoffNumber,
          },
        },
      };
      logger.info('Handoff config generated (JSON)', {
        siteId,
        sessionId: lookupId ?? null,
        hasHandoffSummary: !!handoffSummary,
      });
      return NextResponse.json(response);
    }

    // exoML: <Response><Dial><Number plain_whisper="...">+number</Number></Dial></Response>
    const plainWhisper = escapeXml(whisperText);
    const exoML = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Dial>
        <Number plain_whisper="${plainWhisper}">
            ${escapeXml(handoffNumber)}
        </Number>
    </Dial>
</Response>
`;

    logger.info('Handoff config generated (exoML)', {
      siteId,
      sessionId: lookupId ?? null,
      hasHandoffSummary: !!handoffSummary,
      handoffNumber: handoffNumber.substring(0, 6) + '…',
    });

    return new NextResponse(exoML, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
      },
    });
  } catch (error) {
    logger.error('Handoff config error', {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: 'Internal server error', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
