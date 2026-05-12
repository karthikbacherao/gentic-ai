import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import { getAgentIdFromPhoneNumber, storePhoneNumberMapping } from '@/lib/phone';
import { normalizeConferencePinInput } from '@/lib/twilio/conference-dtmf';

export const runtime = 'nodejs';

const logger = createLogger('twilio-create-call');

const DEFAULT_TWILIO_INCOMING_URL = 'https://askable.gentic.in/api/get-twilio-ws-url';

function sanitizeEnv(value: string | undefined): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  // Some secret managers accidentally include wrapping quotes.
  return trimmed.replace(/^['"]|['"]$/g, '');
}

function getTwilioCredentialDebugInfo(accountSid: string, authToken: string) {
  return {
    sidPrefix: accountSid.slice(0, 4),
    sidLength: accountSid.length,
    tokenLength: authToken.length,
    sidHasWhitespace: /\s/.test(accountSid),
    tokenHasWhitespace: /\s/.test(authToken),
    sidLooksLikeAccountSid: /^AC[a-zA-Z0-9]+$/.test(accountSid),
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { phoneNumber, task, pin: pinRaw, agentId: explicitAgentId } = body;

    if (!phoneNumber) {
      return NextResponse.json({ error: 'phoneNumber is required' }, { status: 400 });
    }

    const accountSid = sanitizeEnv(process.env.TWILIO_ACCOUNT_SID);
    const authToken = sanitizeEnv(process.env.TWILIO_AUTH_TOKEN);
    const fromNumber = sanitizeEnv(process.env.TWILIO_FROM_NUMBER);
    const incomingUrl = sanitizeEnv(process.env.TWILIO_INCOMING_URL) || DEFAULT_TWILIO_INCOMING_URL;

    if (!accountSid || !authToken || !fromNumber) {
      const missingVars = [];
      if (!accountSid) missingVars.push('TWILIO_ACCOUNT_SID');
      if (!authToken) missingVars.push('TWILIO_AUTH_TOKEN');
      if (!fromNumber) missingVars.push('TWILIO_FROM_NUMBER');

      logger.error('Missing required Twilio environment variables', { missingVars });
      return NextResponse.json(
        { error: 'Server configuration error: Missing required Twilio credentials', missingVariables: missingVars },
        { status: 500 }
      );
    }

    let agentId: string | null = typeof explicitAgentId === 'string' && explicitAgentId.trim() ? explicitAgentId.trim() : null;
    if (agentId) {
      try {
        await storePhoneNumberMapping(phoneNumber, agentId);
      } catch (error) {
        logger.warn('Agent mapping store failed for Twilio create-call', {
          error: error instanceof Error ? error.message : String(error),
          phoneNumber,
          agentId,
        });
      }
    }

    if (!agentId) {
    try {
      agentId = await getAgentIdFromPhoneNumber(phoneNumber);
    } catch (error) {
      logger.warn('Agent lookup failed for Twilio create-call', {
        error: error instanceof Error ? error.message : String(error),
        phoneNumber,
      });
    }
    }

    const webhookUrl = new URL(incomingUrl);
    if (agentId) {
      webhookUrl.searchParams.set('agentId', agentId);
    }
    if (task) {
      webhookUrl.searchParams.set('task', String(task));
    }

    if (pinRaw != null && String(pinRaw).trim() !== '') {
      const normalizedPin = normalizeConferencePinInput(String(pinRaw));
      if (!normalizedPin) {
        return NextResponse.json(
          { error: 'Invalid pin: use digits, spaces, hyphens, * and # only' },
          { status: 400 }
        );
      }
      webhookUrl.searchParams.set('pin', normalizedPin);
    }

    const twilioApiUrl = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Calls.json`;
    const authHeader = `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`;

    const params = new URLSearchParams();
    params.append('To', phoneNumber);
    params.append('From', fromNumber);
    params.append('Url', webhookUrl.toString());
    params.append('Method', 'POST');

    const response = await fetch(twilioApiUrl, {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    const rawText = await response.text();
    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(rawText);
    } catch {
      payload = { raw: rawText };
    }

    if (!response.ok) {
      logger.error('Twilio create call failed', {
        status: response.status,
        payload,
        credentialDebug:
          response.status === 401 && accountSid && authToken
            ? getTwilioCredentialDebugInfo(accountSid, authToken)
            : undefined,
      });
      return NextResponse.json(
        {
          error: 'Twilio API error',
          status: response.status,
          details: payload,
        },
        { status: response.status }
      );
    }

    return NextResponse.json({
      success: true,
      call: payload,
      message: 'Twilio call initiated successfully',
    });
  } catch (error: any) {
    logger.error('Unexpected error creating Twilio call', {
      error: error?.message,
    });
    return NextResponse.json(
      { error: 'Internal server error', details: error?.message || 'Unknown error occurred' },
      { status: 500 }
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
    },
  });
}
