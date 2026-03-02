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
import {
  createLemlistLeadInCampaign,
  addLemlistLeadVariables,
} from '@/lib/integrations/lemlist';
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
 * 4. Drafts email content and stores it for use by downstream email tools (HubSpot, Lemlist)
 * 5. Updates HubSpot contact with enrichment + email draft fields so CRM automations can trigger sends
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

        const initialEmailDraft = await draftSalesEmail(
          workflow.id,
          input.userId,
          leadData,
          demoData,
          2
        );

        const followupEmailDraft = await draftSalesEmail(
          workflow.id,
          input.userId,
          leadData,
          demoData,
          3
        );

        const finalEmailDraft = await draftSalesEmail(
          workflow.id,
          input.userId,
          leadData,
          demoData,
          4
        );

        // Ensure we have a Lemlist lead for this contact; create it now if needed.
        let lemlistLeadId = person.lastProvider === 'lemlist'
          ? person.lastProviderId || undefined
          : undefined;

        if (!lemlistLeadId) {
          const campaignId = process.env.LEMLIST_ASKABLE_DEMO_CAMPAIGN_ID;
          if (!campaignId) {
            logger.error(
              'LEMLIST_ASKABLE_DEMO_CAMPAIGN_ID not configured; skipping Lemlist lead creation',
              { personLeadId: person.id }
            );
          } else {
            try {
              const biz = business;
              let firstName: string | undefined;
              let lastName: string | undefined;

              if (person.fullName) {
                const parts = person.fullName.trim().split(/\s+/);
                firstName = parts[0];
                if (parts.length > 1) {
                  lastName = parts.slice(1).join(' ');
                }
              }

              let companyDomain: string | undefined;
              if (biz?.website) {
                try {
                  const url = new URL(biz.website);
                  companyDomain = url.hostname.replace(/^www\./, '');
                } catch {
                  companyDomain = undefined;
                }
              }

              const icebreaker = person.relevanceReason || undefined;

              const lemlistLead = await createLemlistLeadInCampaign({
                campaignId,
                email: person.email,
                firstName,
                lastName,
                companyName: biz?.name || undefined,
                jobTitle: person.roleTitle || undefined,
                linkedinUrl: person.linkedinUrl || undefined,
                phone: person.phoneNumber || undefined,
                companyDomain,
                icebreaker,
              });

              if (lemlistLead?._id) {
                lemlistLeadId = lemlistLead._id;
                await prisma.askCdPersonLead.update({
                  where: { id: person.id },
                  data: {
                    lastProvider: 'lemlist',
                    lastProviderId: lemlistLead._id,
                  },
                });
              }
            } catch (lemlistCreateError) {
              const msg =
                lemlistCreateError instanceof Error
                  ? lemlistCreateError.message
                  : String(lemlistCreateError);
              logger.error('Failed to create Lemlist lead for person', {
                personLeadId: person.id,
                error: msg,
              });
            }
          }
        }

        // Push these drafts into Lemlist custom variables on the lead, if we
        // now have a Lemlist lead ID.
        if (lemlistLeadId) {
          try {
            await addLemlistLeadVariables(lemlistLeadId, {
              initialEmailSubject: initialEmailDraft.subject,
              initialEmailBody: initialEmailDraft.body,
              followupEmailSubject: followupEmailDraft.subject,
              followupEmailBody: followupEmailDraft.body,
              finalEmailSubject: finalEmailDraft.subject,
              finalEmailBody: finalEmailDraft.body,
            });
          } catch (lemlistError) {
            const msg =
              lemlistError instanceof Error
                ? lemlistError.message
                : String(lemlistError);
            logger.error('Failed to add Lemlist variables for person lead', {
              personLeadId: person.id,
              lemlistLeadId,
              error: msg,
            });
          }
        }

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

