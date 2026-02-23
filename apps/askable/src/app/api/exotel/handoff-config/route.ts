/**
 * GET /api/exotel/handoff-config (AS-W-2-6)
 *
 * Session-outcome based: returns JSON config for Exotel Connect or empty/disabled config.
 * - When session handoffData.outcome === 'no_handoff': returns destination.numbers: [] (no transfer).
 * - Otherwise: returns Connect JSON with destination.numbers set to handoff phone number(s) from agent config.
 * Requires sessionId or callSid to resolve session outcome; if no session or outcome is handoff/undefined, returns handoff config.
 *
 * Query: siteId (or agentId), sessionId (or callSid) for session outcome. format=exoml returns legacy exoML; default is JSON for Connect.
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
    const callSid =
      searchParams.get('callSid') ??
      searchParams.get('call_sid') ??
      searchParams.get('CallSid') ??
      searchParams.get('callsid');

    // Some Exotel flows pass agentId/siteId only via CustomField JSON
    const rawCustomField = searchParams.get('CustomField') ?? searchParams.get('customField');
    let customFieldAgentId: string | undefined;
    if (rawCustomField) {
      try {
        const parsed = JSON.parse(rawCustomField);
        if (parsed && typeof parsed === 'object') {
          customFieldAgentId =
            (parsed.agentId as string | undefined) ||
            (parsed.siteId as string | undefined);
        }
      } catch (err) {
        logger.warn('Handoff config: failed to parse CustomField JSON', {
          rawCustomField,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    const siteId =
      searchParams.get('siteId') ??
      searchParams.get('agentId') ??
      customFieldAgentId;
    const format = searchParams.get('format') ?? 'json';

    if (!siteId) {
      logger.warn('Handoff config: missing siteId/agentId', {
        sessionId: sessionId ?? null,
        callSid: callSid ?? null,
        rawCustomField: rawCustomField ?? null,
      });
      return NextResponse.json(
        { error: 'siteId or agentId is required' },
        { status: 400 }
      );
    }

    const agentConfig = await getAgentConfigBySiteId(siteId);
    if (!agentConfig) {
      logger.warn('Handoff config: agent not found or inactive', {
        siteId,
        sessionId: sessionId ?? null,
        callSid: callSid ?? null,
      });
      return NextResponse.json(
        { error: 'Agent not found or inactive' },
        { status: 404 }
      );
    }

    if (!agentConfig.enableHandoff) {
      logger.warn('Handoff config: handoff not enabled for agent', {
        siteId,
        sessionId: sessionId ?? null,
        callSid: callSid ?? null,
      });
      return NextResponse.json(
        { error: 'Handoff not enabled for this agent' },
        { status: 400 }
      );
    }

    const phoneNumbers = agentConfig.handoffConfig?.handoffPhoneNumbers;
    if (!phoneNumbers?.length) {
      logger.warn('Handoff config: no handoff phone numbers configured', {
        siteId,
        sessionId: sessionId ?? null,
        callSid: callSid ?? null,
      });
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

    // Session outcome: if agent decided not to hand off, return empty config (no transfer)
    if (outcome === 'no_handoff') {
      if (format === 'json') {
        const response = {
          fetch_after_attempt: false,
          destination: {
            numbers: [] as string[],
          },
        };
        logger.info('Handoff config: no handoff (session outcome, JSON)', {
          siteId,
          sessionId: lookupId ?? null,
        });
        return NextResponse.json(response);
      }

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
        fetch_after_attempt: false,
        destination: {
          numbers: phoneNumbers,
        },
        record: true,
        recording_channels: 'single' as const,
        max_ringing_duration: 45,
        max_conversation_duration: 3600,
        music_on_hold: {
          type: 'operator_tone' as const,
        },
        start_call_playback: {
          playback_to: 'callee' as const,
          type: 'text' as const,
          value: whisperText,
        },
      };
      logger.info('Handoff config generated (JSON Connect)', {
        siteId,
        sessionId: lookupId ?? null,
        hasHandoffSummary: !!handoffSummary,
        handoffNumbersCount: phoneNumbers.length,
      });
      return NextResponse.json(response);
    }

    // exoML: <Response><Dial><Number plain_whisper="...">+number</Number></Dial></Response>
    const plainWhisper = escapeXml(whisperText);
    const exoML = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Dial>
        <Number>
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
    logger.debug('Handoff config exoML response', {
      siteId,
      sessionId: lookupId ?? null,
      exoML,
    });

    return new NextResponse(exoML, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
      },
    });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    logger.error('Handoff config error', {
      error: err.message,
      stack: err.stack,
      name: err.name,
    });
    return NextResponse.json(
      { error: 'Internal server error', message: err.message },
      { status: 500 }
    );
  }
}
