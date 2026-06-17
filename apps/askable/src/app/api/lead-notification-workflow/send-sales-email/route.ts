/**
 * Send Sales Email API Route
 * 
 * POST /api/lead-notification-workflow/send-sales-email
 * 
 * Sends the approved sales email to the customer and CCs sales team.
 */

import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import { getWorkflow } from '@/lib/workflow/workflow-manager';
import { sendSalesEmailToLead } from '@/lib/workflow/lead-notification';

const logger = createLogger('send-sales-email');

/**
 * Validate authentication secret
 */
function validateAuth(request: NextRequest): boolean {
  const authSecret = process.env.LEAD_NOTIFICATION_AUTH_SECRET;
  if (!authSecret) {
    logger.warn('LEAD_NOTIFICATION_AUTH_SECRET not configured');
    return false;
  }

  const providedSecret = request.headers.get('x-auth-secret') || 
                        request.headers.get('authorization')?.replace('Bearer ', '');
  
  return providedSecret === authSecret;
}

/**
 * POST handler - Send sales email
 */
export async function POST(request: NextRequest) {
  try {
    // Validate authentication
    if (!validateAuth(request)) {
      return NextResponse.json(
        { error: 'Unauthorized - Invalid or missing auth secret' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { workflowId, emailDraft } = body;

    if (!workflowId) {
      return NextResponse.json(
        { error: 'workflowId is required' },
        { status: 400 }
      );
    }

    if (!emailDraft || !emailDraft.subject || !emailDraft.body) {
      return NextResponse.json(
        { error: 'emailDraft with subject and body is required' },
        { status: 400 }
      );
    }

    // Get workflow to retrieve lead data
    const workflow = await getWorkflow(workflowId);
    if (!workflow) {
      return NextResponse.json(
        { error: 'Workflow not found' },
        { status: 404 }
      );
    }

    const leadData = (workflow.config as any)?.leadData;
    if (!leadData || !leadData.email) {
      return NextResponse.json(
        { error: 'Lead data not found in workflow' },
        { status: 400 }
      );
    }

    const result = await sendSalesEmailToLead(
      workflowId,
      workflow.userId,
      leadData,
      emailDraft
    );

    return NextResponse.json({
      success: true,
      message: 'Sales email sent successfully',
      sentTo: result.sentTo,
      cc: result.cc,
    });
  } catch (error) {
    logger.error('Error sending sales email', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });

    return NextResponse.json(
      {
        error: 'Internal server error',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
