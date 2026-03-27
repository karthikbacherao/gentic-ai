import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import { getAgentIdFromPhoneNumber } from '@/lib/phone';

export const runtime = 'nodejs';

const logger = createLogger('exotel-create-call');

interface ExotelCallResponse {
  Call: {
    Sid: string;
    ParentCallSid: string | null;
    DateCreated: string;
    DateUpdated: string;
    AccountSid: string;
    To: string;
    From: string;
    PhoneNumberSid: string;
    Status: string;
    StartTime: string | null;
    EndTime: string | null;
    Duration: string | null;
    Price: string | null;
    Direction: string;
    AnsweredBy: string | null;
    ForwardedFrom: string | null;
    CallerName: string | null;
    Uri: string;
    RecordingUrl: string | null;
  };
}

/**
 * POST /api/exotel/create-call
 * 
 * Creates an outbound call via Exotel API.
 * 
 * Request body:
 * - phoneNumber: The phone number to call (mandatory)
 * - task: Optional task/context for the call
 * 
 * Environment variables required:
 * - EXOTEL_API_KEY: Exotel API key
 * - EXOTEL_API_TOKEN: Exotel API token
 * - EXOTEL_ACCOUNT_SID: Exotel account SID
 * - EXOTEL_SUBDOMAIN: Exotel subdomain (default: api.in.exotel.com for Mumbai)
 * - EXOTEL_CALLER_ID: Exotel virtual number (ExoPhone) to use as CallerId
 * - EXOTEL_APPLET_ID: Exotel applet/app ID for the call flow
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { phone: phoneNumber, task } = body;

    logger.info('📞 [Exotel] Create call request received', {
      phoneNumber,
      hasTask: !!task,
      taskLength: task?.length || 0,
    });

    // Validate required parameters
    if (!phoneNumber) {
      return NextResponse.json(
        { error: 'phoneNumber is required' },
        { status: 400 }
      );
    }

    // Get Exotel API credentials from environment variables
    const apiKey = process.env.EXOTEL_API_KEY;
    const apiToken = process.env.EXOTEL_API_TOKEN;
    const accountSid = process.env.EXOTEL_ACCOUNT_SID;
    const subdomain = process.env.EXOTEL_SUBDOMAIN || 'api.in.exotel.com'; // Default to Mumbai cluster
    const callerId = process.env.EXOTEL_CALLER_ID;
    const appletId = process.env.EXOTEL_APPLET_ID;

    // Validate required environment variables
    if (!apiKey || !apiToken || !accountSid || !callerId || !appletId) {
      const missingVars = [];
      if (!apiKey) missingVars.push('EXOTEL_API_KEY');
      if (!apiToken) missingVars.push('EXOTEL_API_TOKEN');
      if (!accountSid) missingVars.push('EXOTEL_ACCOUNT_SID');
      if (!callerId) missingVars.push('EXOTEL_CALLER_ID');
      if (!appletId) missingVars.push('EXOTEL_APPLET_ID');

      logger.error('❌ [Exotel] Missing required environment variables', {
        missingVars,
      });

      return NextResponse.json(
        {
          error: 'Server configuration error: Missing required Exotel credentials',
          missingVariables: missingVars,
        },
        { status: 500 }
      );
    }

    // Build the Exotel API URL (without credentials in URL)
    // Format: https://<subdomain>/v1/Accounts/<account_sid>/Calls/connect.json
    const exotelApiUrl = `https://${subdomain}/v1/Accounts/${accountSid}/Calls/connect.json`;

    // Lookup agent ID from phone number
    let agentId: string = "askable-homepage-agent"

/*
    try {
      agentId = await getAgentIdFromPhoneNumber(phoneNumber);
      if (agentId) {
        logger.info('✅ [Exotel] Agent ID found for phone number', {
          phoneNumber,
          agentId,
        });
      } else {
        logger.info('ℹ️ [Exotel] No agent ID found for phone number', {
          phoneNumber,
          note: 'Will use default agent ID if configured',
        });
      }
    } catch (error) {
      logger.warn('⚠️ [Exotel] Error looking up agent ID, continuing without it', {
        error: error instanceof Error ? error.message : String(error),
        phoneNumber,
      });
    }
*/

    // Build the applet URL
    // Format: http://my.exotel.com/{account_sid}/exoml/start_voice/{applet_id}
    // Note: Exotel does NOT support query parameters in the applet URL
    // Custom parameters must be passed via CustomField instead
    const appletUrl = `http://my.exotel.com/${accountSid}/exoml/start_voice/${appletId}`;

    // Prepare POST parameters for Exotel API
    const params = new URLSearchParams();
    params.append('From', phoneNumber);
    params.append('CallerId', callerId);
    params.append('Url', appletUrl);

    // Pass custom parameters via CustomField
    // Exotel passes CustomField to the applet, which can then forward it as custom_parameters
    // Format: JSON string with agentId and optional task
    const customFieldData: Record<string, string> = {};
    if (agentId) {
      customFieldData.agentId = agentId;
    }
    if (task) {
      customFieldData.task = task;
    }
    
    // Only add CustomField if we have data to pass
    if (Object.keys(customFieldData).length > 0) {
      params.append('CustomField', JSON.stringify(customFieldData));
    }

    // Optional: Set call type to transactional
    params.append('CallType', 'trans');

    // Create Basic Auth header (base64 encode apiKey:apiToken)
    const credentials = Buffer.from(`${apiKey}:${apiToken}`).toString('base64');
    const authHeader = `Basic ${credentials}`;

    logger.info('📞 [Exotel] Calling Exotel API', {
      apiUrl: exotelApiUrl,
      appletUrl,
      from: phoneNumber,
      callerId,
      hasTask: !!task,
      agentId: agentId || 'not found',
    });

    // Make the API call to Exotel with Basic Auth header
    const response = await fetch(exotelApiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': authHeader,
      },
      body: params.toString(),
    });

    const responseText = await response.text();
    let responseData: ExotelCallResponse | { error?: string };

    // Try to parse as JSON
    try {
      responseData = JSON.parse(responseText);
    } catch (parseError) {
      logger.error('❌ [Exotel] Failed to parse Exotel API response', {
        status: response.status,
        statusText: response.statusText,
        responseText: responseText.substring(0, 500),
      });

      return NextResponse.json(
        {
          error: 'Failed to parse Exotel API response',
          details: responseText.substring(0, 500),
        },
        { status: 500 }
      );
    }

    if (!response.ok) {
      logger.error('❌ [Exotel] Exotel API returned error', {
        status: response.status,
        statusText: response.statusText,
        responseData,
      });

      return NextResponse.json(
        {
          error: 'Exotel API error',
          status: response.status,
          details: responseData,
        },
        { status: response.status }
      );
    }

    logger.info('✅ [Exotel] Call created successfully', {
      callSid: (responseData as ExotelCallResponse).Call?.Sid,
      status: (responseData as ExotelCallResponse).Call?.Status,
    });

    // Return the call details
    return NextResponse.json(
      {
        success: true,
        call: (responseData as ExotelCallResponse).Call,
        message: 'Call initiated successfully',
      },
      {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      }
    );
  } catch (error: any) {
    logger.error('❌ [Exotel] Unexpected error creating call', {
      error: error?.message,
      stack: error?.stack,
    });

    return NextResponse.json(
      {
        error: 'Internal server error',
        details: error?.message || 'Unknown error occurred',
      },
      { status: 500 }
    );
  }
}

// Handle OPTIONS for CORS
export async function OPTIONS(request: NextRequest) {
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
