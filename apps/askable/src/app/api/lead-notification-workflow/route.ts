/**
 * Lead Notification Workflow API Route
 * 
 * POST /api/lead-notification-workflow
 * 
 * Receives a new lead from external API and initiates the workflow:
 * 1. Create demo (business leads)
 * 2. Draft sales email
 * 3. Add lead to Lemlist campaign
 * 4. Send approval email to admins
 */

import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import { createWorkflow, updateWorkflowStatus, addWorkflowUpdate, WorkflowStatus, WorkflowUpdateType } from '@/lib/workflow/workflow-manager';
import {
  createDemoForLead,
  draftSalesEmail,
  draftStandardSalesEmail,
  addLeadToLemlistCampaign,
  sendApprovalEmail,
  sendSalesEmailToLead,
  isLeadNotificationAutoApproveEnabled,
  isBusinessLead,
} from '@/lib/workflow/lead-notification';

const logger = createLogger('lead-notification-workflow');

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
 * POST handler - Initiate lead notification workflow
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

    // Parse payload
    const body = await request.json();
    const { record } = body;

    if (!record || !record.email) {
      return NextResponse.json(
        { error: 'Invalid payload - record.email is required' },
        { status: 400 }
      );
    }

    // Extract lead data
    const leadData = {
      email: record.email,
      name: record.name || record.email,
      phoneNumber: record.phoneNumber || undefined,
      website: record.website || undefined,
      businessName: record.businessName || record.companyName || undefined,
    };

    logger.info('Lead notification workflow initiated', {
      email: leadData.email,
      name: leadData.name,
    });

    // Create workflow
    // Use a system user ID or create a default one
    const systemUserId = process.env.SYSTEM_USER_ID || 'system';
    const tenantId = process.env.LEAD_WORKFLOW_TENANT_ID || 'askable-global';

    const workflow = await createWorkflow({
      tenantId,
      userId: systemUserId,
      title: `Lead Notification - ${leadData.email}`,
      description: `Workflow for new lead: ${leadData.email}`,
      type: 'lead-notification',
      config: {
        leadData,
      },
    });

    await updateWorkflowStatus(workflow.id, WorkflowStatus.RUNNING);
    await addWorkflowUpdate(
      workflow.id,
      systemUserId,
      WorkflowUpdateType.INFO,
      `Workflow started for lead: ${leadData.email}`
    );

    // Check if this is a business lead (has business domain) or generic email
    const isBusiness = isBusinessLead(leadData);
    logger.info('Lead type determined', {
      workflowId: workflow.id,
      email: leadData.email,
      isBusiness,
      hasWebsite: !!leadData.website,
    });

    // Step 1: Create demo (only for business leads)
    let demoData;
    let stepOrder = 1;
    
    if (isBusiness) {
      try {
        demoData = await createDemoForLead(workflow.id, systemUserId, leadData, stepOrder);
        logger.info('Demo created', { workflowId: workflow.id, demoData });
        stepOrder++;
      } catch (error) {
        logger.error('Failed to create demo', {
          error: error instanceof Error ? error.message : String(error),
          workflowId: workflow.id,
        });
        // Continue workflow even if demo creation fails
        stepOrder++;
      }
    } else {
      await addWorkflowUpdate(
        workflow.id,
        systemUserId,
        WorkflowUpdateType.INFO,
        `Skipping demo creation - generic email provider detected (${leadData.email.split('@')[1]})`
      );
      logger.info('Skipping demo creation for generic email', {
        workflowId: workflow.id,
        email: leadData.email,
      });
    }

    // Step 2: Draft sales email (different template for business vs generic)
    let emailDraft;
    try {
      if (isBusiness && demoData) {
        // Business lead with demo - personalized email with demo link
        emailDraft = await draftSalesEmail(workflow.id, systemUserId, leadData, demoData, stepOrder);
        logger.info('Business email drafted with demo', { workflowId: workflow.id });
      } else {
        // Generic email lead - standard email without demo
        emailDraft = await draftStandardSalesEmail(workflow.id, systemUserId, leadData, stepOrder);
        logger.info('Standard email drafted (no demo)', { workflowId: workflow.id });
      }
      stepOrder++;
    } catch (error) {
      logger.error('Failed to draft email', {
        error: error instanceof Error ? error.message : String(error),
        workflowId: workflow.id,
      });
      await updateWorkflowStatus(workflow.id, WorkflowStatus.FAILED);
      throw error;
    }

    // Step 3: Add lead to Lemlist email campaign (drafted copy as variables)
    try {
      const lemlistResult = await addLeadToLemlistCampaign(
        workflow.id,
        systemUserId,
        leadData,
        emailDraft,
        demoData || null,
        stepOrder
      );
      logger.info('Lemlist campaign step finished', {
        workflowId: workflow.id,
        skipped: lemlistResult.skipped,
        lemlistLeadId: lemlistResult.lemlistLeadId,
        error: lemlistResult.error,
      });
      stepOrder++;
    } catch (error) {
      logger.error('Unexpected error in Lemlist step', {
        error: error instanceof Error ? error.message : String(error),
        workflowId: workflow.id,
      });
      // Non-fatal: continue to approval so sales can still review
    }

    const autoApprove = isLeadNotificationAutoApproveEnabled();

    if (autoApprove) {
      // Step 4: Auto-approve and send sales email (skip admin approval)
      try {
        await sendSalesEmailToLead(
          workflow.id,
          systemUserId,
          leadData,
          emailDraft,
          stepOrder,
          { autoApproved: true }
        );
        logger.info('Sales email auto-approved and sent', { workflowId: workflow.id });
      } catch (error) {
        logger.error('Failed to auto-send sales email', {
          error: error instanceof Error ? error.message : String(error),
          workflowId: workflow.id,
        });
        await updateWorkflowStatus(workflow.id, WorkflowStatus.FAILED);
        throw error;
      }

      await updateWorkflowStatus(workflow.id, WorkflowStatus.COMPLETED, {
        waitingForApproval: false,
        autoApproved: true,
        emailDraft,
        demoData: demoData || null,
        leadData,
        isBusinessLead: isBusiness,
      });

      return NextResponse.json({
        success: true,
        workflowId: workflow.id,
        message: 'Lead notification workflow completed — sales email auto-approved and sent',
        status: 'completed',
      });
    }

    // Step 4: Send approval email
    try {
      await sendApprovalEmail(workflow.id, systemUserId, leadData, emailDraft, stepOrder);
      logger.info('Approval email sent', { workflowId: workflow.id });
    } catch (error) {
      logger.error('Failed to send approval email', {
        error: error instanceof Error ? error.message : String(error),
        workflowId: workflow.id,
      });
      await updateWorkflowStatus(workflow.id, WorkflowStatus.FAILED);
      throw error;
    }

    // Store email draft in workflow result for easy access
    await updateWorkflowStatus(workflow.id, WorkflowStatus.PAUSED, {
      waitingForApproval: true,
      emailDraft,
      demoData: demoData || null, // null for generic email leads
      leadData,
      isBusinessLead: isBusiness,
    });

    return NextResponse.json({
      success: true,
      workflowId: workflow.id,
      message: 'Lead notification workflow initiated successfully',
      status: 'waiting_for_approval',
    });
  } catch (error) {
    logger.error('Error in lead notification workflow', {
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
