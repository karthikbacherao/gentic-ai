/**
 * Send Sales Email API Route
 * 
 * POST /api/lead-notification-workflow/send-sales-email
 * 
 * Sends the approved sales email to the customer and CCs sales team.
 */

import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import { getWorkflow, updateWorkflowStatus, addWorkflowUpdate, WorkflowStatus, WorkflowUpdateType } from '@/lib/workflow/workflow-manager';
import { sendEmail } from '@/lib/email';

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

    // Get sales email addresses
    const salesEmails = process.env.SALES_EMAILS || process.env.ASKABLE_SALES_EMAILS;
    if (!salesEmails) {
      logger.warn('SALES_EMAILS or ASKABLE_SALES_EMAILS not configured');
    }

    const ccEmails = salesEmails 
      ? salesEmails.split(',').map(e => e.trim()).filter(Boolean)
      : [];

    // Send email to customer
    await sendEmail({
      to: leadData.email,
      cc: ccEmails.length > 0 ? ccEmails : undefined,
      subject: emailDraft.subject,
      html: emailDraft.body,
      text: emailDraft.body.replace(/<[^>]*>/g, ''), // Strip HTML for text version
    });

    // Update workflow status
    await updateWorkflowStatus(workflowId, WorkflowStatus.COMPLETED, {
      emailSent: true,
      sentAt: new Date().toISOString(),
      recipient: leadData.email,
      cc: ccEmails,
    });

    await addWorkflowUpdate(
      workflowId,
      workflow.userId,
      WorkflowUpdateType.SUCCESS,
      `Sales email sent to ${leadData.email}${ccEmails.length > 0 ? ` (CC: ${ccEmails.join(', ')})` : ''}`
    );

    logger.info('Sales email sent successfully', {
      workflowId,
      to: leadData.email,
      cc: ccEmails,
    });

    return NextResponse.json({
      success: true,
      message: 'Sales email sent successfully',
      sentTo: leadData.email,
      cc: ccEmails,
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
