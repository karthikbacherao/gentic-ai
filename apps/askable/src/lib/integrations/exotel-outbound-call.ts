/**
 * Shared Exotel outbound call helper (customer-call + integration telephony H27).
 */

import { createLogger } from '@/lib/utils/logger';
import { normalizePhoneNumber, storePhoneNumberMapping } from '@/lib/phone';

const logger = createLogger(`exotel-outbound-call`);

export interface ExotelOutboundCallInput {
  phoneNumber: string;
  agentId: string;
  task?: string;
  correlationId?: string;
}

export interface ExotelOutboundCallResult {
  callSid: string;
  status: string;
  raw: unknown;
}

interface ExotelCallResponse {
  Call?: {
    Sid?: string;
    Status?: string;
  };
}

/**
 * Places an outbound Exotel call using platform credentials.
 */
export async function triggerExotelOutboundCall(
  input: ExotelOutboundCallInput,
): Promise<ExotelOutboundCallResult> {

  const apiKey = process.env.EXOTEL_API_KEY;
  const apiToken = process.env.EXOTEL_API_TOKEN;
  const accountSid = process.env.EXOTEL_ACCOUNT_SID;
  const subdomain = process.env.EXOTEL_SUBDOMAIN || `api.in.exotel.com`;
  const callerId = process.env.EXOTEL_CALLER_ID;
  const appletId = process.env.EXOTEL_APPLET_ID;

  if (!apiKey || !apiToken || !accountSid || !callerId || !appletId) {
    throw new Error(
      `Exotel is not configured (EXOTEL_API_KEY, EXOTEL_API_TOKEN, ` +
        `EXOTEL_ACCOUNT_SID, EXOTEL_CALLER_ID, EXOTEL_APPLET_ID)`,
    );
  }

  const normalized = normalizePhoneNumber(input.phoneNumber);
  if (!normalized) {
    throw new Error(`Invalid phone number: ${input.phoneNumber}`);
  }

  await storePhoneNumberMapping(input.phoneNumber, input.agentId);

  const exotelApiUrl =
    `https://${subdomain}/v1/Accounts/${accountSid}/Calls/connect.json`;
  const appletUrl =
    `http://my.exotel.com/${accountSid}/exoml/start_voice/${appletId}`;

  const params = new URLSearchParams();
  params.append(`From`, input.phoneNumber);
  params.append(`CallerId`, callerId);
  params.append(`Url`, appletUrl);
  params.append(`CallType`, `trans`);

  const customFieldData: Record<string, string> = {
    agentId: input.agentId,
  };
  if (input.task) {
    customFieldData.task = input.task;
  }
  if (input.correlationId) {
    customFieldData.correlationId = input.correlationId;
  }
  params.append(`CustomField`, JSON.stringify(customFieldData));

  const credentials = Buffer.from(`${apiKey}:${apiToken}`).toString(`base64`);

  logger.info(`Exotel outbound call`, {
    phone: normalized,
    agentId: input.agentId,
    correlationId: input.correlationId,
  });

  const response = await fetch(exotelApiUrl, {
    method: `POST`,
    headers: {
      'Content-Type': `application/x-www-form-urlencoded`,
      Authorization: `Basic ${credentials}`,
    },
    body: params.toString(),
  });

  const responseText = await response.text();
  let responseData: ExotelCallResponse;
  try {
    responseData = JSON.parse(responseText) as ExotelCallResponse;
  } catch {
    throw new Error(
      `Exotel response parse failed (${response.status}): ` +
        responseText.slice(0, 300),
    );
  }

  if (!response.ok) {
    throw new Error(
      `Exotel API error (${response.status}): ` +
        JSON.stringify(responseData).slice(0, 500),
    );
  }

  const callSid = responseData.Call?.Sid;
  if (!callSid) {
    throw new Error(`Exotel response missing Call.Sid`);
  }

  return {
    callSid,
    status: responseData.Call?.Status ?? `queued`,
    raw: responseData,
  };

}
