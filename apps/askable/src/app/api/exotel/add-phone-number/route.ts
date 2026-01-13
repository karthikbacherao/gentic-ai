import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import { storePhoneNumberMapping, normalizePhoneNumber } from '@/lib/phone';

export const runtime = 'nodejs';

const logger = createLogger('exotel-add-phone-number');

/**
 * POST /api/exotel/add-phone-number
 * 
 * Associates a phone number with an agent ID and stores it in Redis.
 * 
 * Request body:
 * - phoneNumber: The phone number to associate (mandatory)
 * - agentId: The agent ID to associate with the phone number (mandatory)
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { phoneNumber, agentId } = body;

    logger.info('📞 [Exotel] Add phone number mapping request received', {
      phoneNumber,
      agentId,
    });

    // Validate required parameters
    if (!phoneNumber) {
      return NextResponse.json(
        { error: 'phoneNumber is required' },
        { status: 400 }
      );
    }

    if (!agentId) {
      return NextResponse.json(
        { error: 'agentId is required' },
        { status: 400 }
      );
    }

    // Normalize and store the mapping
    const normalized = normalizePhoneNumber(phoneNumber);
    
    if (!normalized) {
      return NextResponse.json(
        { error: 'Invalid phone number format' },
        { status: 400 }
      );
    }

    await storePhoneNumberMapping(phoneNumber, agentId);

    logger.info('✅ [Exotel] Phone number mapping stored successfully', {
      phoneNumber: normalized,
      agentId,
    });

    return NextResponse.json(
      {
        success: true,
        phoneNumber: normalized,
        agentId,
        message: 'Phone number mapping stored successfully',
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
    logger.error('❌ [Exotel] Unexpected error storing phone number mapping', {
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
