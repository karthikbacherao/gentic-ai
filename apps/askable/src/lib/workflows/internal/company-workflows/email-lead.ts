import prisma from '@repo/database';
import {
  createWorkflow,
  createWorkflowStep,
  updateWorkflowStatus,
  updateWorkflowStepStatus,
  addWorkflowUpdate,
  WorkflowStatus,
  WorkflowStepStatus,
  WorkflowUpdateType,
} from '@/lib/workflow/workflow-manager';
import {
  createDemoForLead,
  draftSalesEmail,
  type LeadData,
} from '@/lib/workflow/lead-notification';
import { sendEmail } from '@/lib/email';
import { ensureDemoSubscriber, sendEmailViaMailerLite } from '@/lib/integrations/mailerlite';
import { createLogger } from '@/lib/utils/logger';

const logger = createLogger('internal-company-email-lead');

export interface EmailLeadWorkflowInput {
  tenantId: string;
  userId: string;
  personLeadIds: string[];
}

export interface EmailLeadWorkflowResult {
  workflowId: string;
  processedLeadIds: string[];
}

/**
 * For a set of AskCdPersonLead IDs, this workflow:
 * 1. Fetches the person and associated business lead
 * 2. Creates an Askable demo for the business (if possible)
 * 3. Drafts a personalized sales email that includes the demo link
 * 4. Sends the email via internal nodemailer
 * 5. Adds/updates the lead as a MailerLite subscriber for follow-up automations
 */
export async function runEmailLeadWorkflow(
  input: EmailLeadWorkflowInput
): Promise<EmailLeadWorkflowResult> {
  if (!input.personLeadIds.length) {
    throw new Error('No personLeadIds provided');
  }

  const workflow = await createWorkflow({
    tenantId: input.tenantId,
    userId: input.userId,
    title: 'Email Leads',
    description: `Email ${input.personLeadIds.length} leads with Askable demos`,
    type: 'internal-company-email-leads',
    config: {
      personLeadIds: input.personLeadIds,
    },
  });

  const step = await createWorkflowStep(
    workflow.id,
    {
      stepId: 'email-leads',
      title: 'Email leads with Askable demos',
      description:
        'Create Askable demos, draft personalized emails, and trigger MailerLite sends for selected leads.',
      order: 1,
    },
    input.userId
  );

  await updateWorkflowStepStatus(step.id, WorkflowStepStatus.RUNNING);
  await addWorkflowUpdate(
    workflow.id,
    input.userId,
    WorkflowUpdateType.INFO,
    `Starting email workflow for ${input.personLeadIds.length} leads`,
    step.id
  );

  const processed: string[] = [];

  try {
    const leads = await prisma.askCdPersonLead.findMany({
      where: { id: { in: input.personLeadIds } },
      include: { businessLead: true },
    });

    // Resolve sales CC emails once for this workflow run
    const salesEmailsEnv =
      process.env.SALES_EMAILS || process.env.ASKABLE_SALES_EMAILS || '';
    const salesCc =
      salesEmailsEnv
        .split(',')
        .map((e) => e.trim())
        .filter(Boolean) || [];

    for (const person of leads) {
      if (!person.email) {
        logger.warn('Skipping person lead without email', { id: person.id });
        continue;
      }

      const business = person.businessLead;
      const leadData: LeadData = {
        email: person.email,
        name: person.fullName || undefined,
        phoneNumber: person.phoneNumber || undefined,
        website: business?.website || undefined,
        businessName: business?.name || undefined,
      };

      try {
        const demoData = await createDemoForLead(
          workflow.id,
          input.userId,
          leadData,
          1
        );

        const emailDraft = await draftSalesEmail(
          workflow.id,
          input.userId,
          leadData,
          demoData,
          2
        );

        const demoUrl: string | undefined =
          (demoData && demoData.fullDemoUrl) ||
          (demoData && demoData.demoUrl) ||
          undefined;

        // Send the email using internal nodemailer, CC-ing sales if configured
        await sendEmail({
          to: person.email,
          cc: salesCc.length > 0 ? salesCc : undefined,
          subject: emailDraft.subject,
          html: emailDraft.body,
          text: emailDraft.body.replace(/<[^>]*>/g, ''),
        });

        // Ensure subscriber exists in MailerLite for follow-up automations
        const { subscriberId } = await ensureDemoSubscriber({
          email: person.email,
          fullName: person.fullName || undefined,
          tenantId: input.tenantId,
          userId: input.userId,
          personLeadId: person.id,
        });

        await prisma.askCdPersonLead.update({
          where: { id: person.id },
          data: { status: 'email-sent' },
        });

        processed.push(person.id);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        logger.error('Failed to process email workflow for person lead', {
          personLeadId: person.id,
          error: message,
        });

        await addWorkflowUpdate(
          workflow.id,
          input.userId,
          WorkflowUpdateType.ERROR,
          `Failed to email lead ${person.email}: ${message}`,
          step.id
        );
      }
    }

    await updateWorkflowStepStatus(step.id, WorkflowStepStatus.COMPLETED, {
      processedLeadIds: processed,
    });

    await addWorkflowUpdate(
      workflow.id,
      input.userId,
      WorkflowUpdateType.SUCCESS,
      `Email workflow completed for ${processed.length} leads`,
      step.id
    );

    await updateWorkflowStatus(workflow.id, WorkflowStatus.COMPLETED, {
      processedLeadIds: processed,
    });

    return {
      workflowId: workflow.id,
      processedLeadIds: processed,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await updateWorkflowStepStatus(step.id, WorkflowStepStatus.FAILED, undefined, message);
    await addWorkflowUpdate(
      workflow.id,
      input.userId,
      WorkflowUpdateType.ERROR,
      `Email leads workflow failed: ${message}`,
      step.id
    );
    await updateWorkflowStatus(workflow.id, WorkflowStatus.FAILED, {
      error: message,
    });
    throw error;
  }
}

