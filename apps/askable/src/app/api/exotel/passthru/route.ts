import { NextRequest, NextResponse } from 'next/server';
import redis from '@/lib/redis';
import { createLogger } from '@/lib/utils/logger';

export const runtime = 'nodejs';

const logger = createLogger('exotel-passthru');

interface PassthruData {
  from: string;
  callSid: string;
  streamStatus: string;
  to?: string;
  accountSid?: string;
  timestamp?: string;
  [key: string]: string | undefined;
}

/**
 * Store session completion details in Redis
 */
async function storeSessionCompletion(data: PassthruData): Promise<void> {
  try {
    const key = `exotel:session:completion:${data.callSid}`;
    const completionData = {
      ...data,
      timestamp: data.timestamp || new Date().toISOString(),
      storedAt: new Date().toISOString(),
    };
    
    // Store for 7 days (604800 seconds)
    await redis.set(key, JSON.stringify(completionData), { ex: 604800 });
    
    logger.info('✅ [Exotel] Session completion stored in Redis', {
      callSid: data.callSid,
      from: data.from,
      streamStatus: data.streamStatus,
      key,
    });
  } catch (error: any) {
    logger.error('❌ [Exotel] Error storing session completion', {
      error: error?.message,
      callSid: data.callSid,
    });
    throw error;
  }
}

/**
 * GET /api/exotel/passthru
 * 
 * Exotel Passthru Applet sends GET request with:
 * - From: Caller's phone number
 * - CallSid: Unique call session ID
 * - Stream[Status]: Bot session completion status
 * - Other Exotel parameters
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Extract standard Exotel Passthru fields
    const from = searchParams.get('From') || '';
    const callSid = searchParams.get('CallSid') || '';
    const streamStatus = searchParams.get('Stream[Status]') || 
                        searchParams.get('StreamStatus') || 
                        searchParams.get('Status') || 
                        'unknown';
    
    // Extract additional fields
    const to = searchParams.get('To') || '';
    const accountSid = searchParams.get('AccountSid') || '';
    
    logger.info('📥 [Exotel] Passthru GET request received', {
      from,
      callSid,
      streamStatus,
      to,
      accountSid,
      allParams: Object.fromEntries(searchParams.entries()),
    });

    if (!callSid) {
      logger.warn('⚠️ [Exotel] Passthru request missing CallSid', {
        params: Object.fromEntries(searchParams.entries()),
      });
      
      return NextResponse.json(
        { error: 'CallSid is required' },
        { status: 400 }
      );
    }

    // Prepare completion data
    const completionData: PassthruData = {
      from,
      callSid,
      streamStatus,
      to: to || undefined,
      accountSid: accountSid || undefined,
      timestamp: new Date().toISOString(),
    };

    // Store in Redis
    await storeSessionCompletion(completionData);

    // Return success response
    return NextResponse.json({
      success: true,
      message: 'Session completion details stored',
      callSid,
      streamStatus,
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });

  } catch (error: any) {
    logger.error('❌ [Exotel] Error processing passthru GET request', {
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

/**
 * POST /api/exotel/passthru
 * 
 * Exotel Passthru Applet sends POST request with:
 * - From: Caller's phone number
 * - CallSid: Unique call session ID
 * - Stream[Status]: Bot session completion status
 * - Other Exotel parameters (in body or query params)
 */
export async function POST(request: NextRequest) {
  try {
    // Try to get data from body first, then fallback to query params
    let bodyData: any = {};
    try {
      bodyData = await request.json().catch(() => ({}));
    } catch {
      // Body might be empty or not JSON
    }

    const { searchParams } = new URL(request.url);
    
    // Extract standard Exotel Passthru fields from body or query params
    const from = bodyData.From || bodyData.from || searchParams.get('From') || '';
    const callSid = bodyData.CallSid || bodyData.callSid || searchParams.get('CallSid') || '';
    const streamStatus = bodyData['Stream[Status]'] || 
                        bodyData.StreamStatus || 
                        bodyData.Status || 
                        bodyData.status ||
                        searchParams.get('Stream[Status]') || 
                        searchParams.get('StreamStatus') || 
                        searchParams.get('Status') || 
                        'unknown';
    
    // Extract additional fields
    const to = bodyData.To || bodyData.to || searchParams.get('To') || '';
    const accountSid = bodyData.AccountSid || bodyData.accountSid || searchParams.get('AccountSid') || '';
    
    logger.info('📥 [Exotel] Passthru POST request received', {
      from,
      callSid,
      streamStatus,
      to,
      accountSid,
      bodyData,
      queryParams: Object.fromEntries(searchParams.entries()),
    });

    if (!callSid) {
      logger.warn('⚠️ [Exotel] Passthru request missing CallSid', {
        bodyData,
        queryParams: Object.fromEntries(searchParams.entries()),
      });
      
      return NextResponse.json(
        { error: 'CallSid is required' },
        { status: 400 }
      );
    }

    // Prepare completion data
    const completionData: PassthruData = {
      from,
      callSid,
      streamStatus,
      to: to || undefined,
      accountSid: accountSid || undefined,
      timestamp: new Date().toISOString(),
    };

    // Store in Redis
    await storeSessionCompletion(completionData);

    // Return success response
    return NextResponse.json({
      success: true,
      message: 'Session completion details stored',
      callSid,
      streamStatus,
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });

  } catch (error: any) {
    logger.error('❌ [Exotel] Error processing passthru POST request', {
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
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
    },
  });
}

