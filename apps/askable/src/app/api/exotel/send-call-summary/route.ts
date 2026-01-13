import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import { getCallSummaryBySessionId, normalizePhoneNumber } from '@/lib/phone';
import { sendCallSummaryEmail } from '@/lib/email';

export const runtime = 'nodejs';

const logger = createLogger('exotel-send-call-summary');

/**
 * POST /api/exotel/send-call-summary
 * 
 * Sends call summary via email using nodemailer.
 * 
 * Request body:
 * - sessionId: Session ID of the call (required)
 * - toEmail: Recipient email address (required)
 * - fromPhoneNumber: Caller's phone number (From) - optional, will be retrieved from summary if not provided
 * - toPhoneNumber: Called phone number (To) - optional
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sessionId, toEmail, fromPhoneNumber, toPhoneNumber } = body;

    logger.info('📧 [Exotel] Send call summary email request received', {
      sessionId,
      toEmail,
      hasFromPhone: !!fromPhoneNumber,
      hasToPhone: !!toPhoneNumber,
    });

    // Validate required parameters
    if (!sessionId) {
      return NextResponse.json(
        { error: 'sessionId is required' },
        { status: 400 }
      );
    }

    if (!toEmail) {
      return NextResponse.json(
        { error: 'toEmail is required' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(toEmail)) {
      return NextResponse.json(
        { error: 'Invalid email address format' },
        { status: 400 }
      );
    }

    // Get call summary from Redis
    const callSummary = await getCallSummaryBySessionId(sessionId);
    if (!callSummary) {
      logger.warn('⚠️ [Exotel] Call summary not found', { sessionId });
      return NextResponse.json(
        { error: 'Call summary not found for the provided sessionId' },
        { status: 404 }
      );
    }

    // Use provided phone numbers or fallback to summary phone numbers
    const fromPhone = fromPhoneNumber 
      ? normalizePhoneNumber(fromPhoneNumber)
      : callSummary.phoneNumber;
    
    const toPhone = toPhoneNumber 
      ? normalizePhoneNumber(toPhoneNumber)
      : callSummary.toPhoneNumber;

    if (!fromPhone) {
      return NextResponse.json(
        { error: 'From phone number is required but not found in summary or request' },
        { status: 400 }
      );
    }

    // Send email
    await sendCallSummaryEmail(callSummary, toEmail, fromPhone, toPhone);

    logger.info('✅ [Exotel] Call summary email sent successfully', {
      sessionId,
      toEmail,
      fromPhone,
      toPhone,
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Call summary email sent successfully',
        sessionId,
        toEmail,
        fromPhone,
        toPhone,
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
    logger.error('❌ [Exotel] Unexpected error sending call summary email', {
      error: error?.message,
      stack: error?.stack,
    });

    // Check if it's an email configuration error
    if (error?.message?.includes('Email configuration missing')) {
      return NextResponse.json(
        {
          error: 'Email service not configured',
          details: 'EMAIL_SERVER, EMAIL_USER, and EMAIL_PASS environment variables are required',
        },
        { status: 500 }
      );
    }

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
