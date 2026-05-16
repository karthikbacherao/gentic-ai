import {
  WM_LEAD_EMAIL_SEND_AGENT_ID,
  buildLeadEmailSendStepConfig,
  pickLeadRecipientEmail,
} from '@repo/lib/gentic/wm';
import {
  loadAgentOutputForCompletedStep,
  type WmDispatchExtras,
} from '@/lib/wm-hitl-draft';

export type LeadEmailSendContext = {
  draftText?: string;
  to?: string;
};

export async function loadLeadEmailSendContext(
  tx: Parameters<Parameters<typeof import('@repo/database').default.$transaction>[0]>[0],
  instanceId: string,
  inputPayloadJson: Record<string, unknown> | undefined,
): Promise<LeadEmailSendContext> {
  const draftText = await loadAgentOutputForCompletedStep(tx, instanceId, 'draft_email');
  const extractOutput = await loadAgentOutputForCompletedStep(tx, instanceId, 'extract_lead_data');
  const to = pickLeadRecipientEmail(extractOutput, inputPayloadJson);
  return { draftText, to };
}

export function enrichLeadEmailSendDispatchExtras(
  extras: WmDispatchExtras,
  ctx: LeadEmailSendContext,
): WmDispatchExtras {
  const built = buildLeadEmailSendStepConfig(ctx);
  const task =
    extras.task ??
    ({
      instructions:
        'Send the approved email draft to the lead recipient using SMTP. Do not simulate sending in prose only.',
    } as const);

  if (!built) {
    return {
      ...extras,
      agentId: WM_LEAD_EMAIL_SEND_AGENT_ID,
      task,
    };
  }

  return {
    ...extras,
    agentId: WM_LEAD_EMAIL_SEND_AGENT_ID,
    task,
    stepConfig: {
      ...extras.stepConfig,
      ...built,
    },
  };
}
