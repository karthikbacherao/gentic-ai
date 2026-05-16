import { z } from 'zod';
import { inferHitlReviewersFromTexts } from './hitl-step-config';
import {
  WM_LEAD_EMAIL_SEND_AGENT_ID,
} from './lead-email-constants';

export const leadEmailSendConfigSchema = z
  .object({
    to: z.string().email(),
    subject: z.string().min(1).max(512),
    body: z.string().min(1).max(64_000),
    cc: z.array(z.string().email()).max(16).optional(),
  })
  .strict();

export type LeadEmailSendConfig = z.infer<typeof leadEmailSendConfigSchema>;

/** Parses **`Subject:`** line + body from a draft_email LLM **`agentOutput`**. */
export function parseEmailDraftFromAgentOutput(text: string): { subject: string; body: string } {
  const trimmed = text.trim();
  const subjectMatch = trimmed.match(/^Subject:\s*(.+?)(?:\r?\n\r?\n|\r?\n)/i);
  const subject = subjectMatch?.[1]?.trim() || 'Message from Askable';
  const body = (subjectMatch ? trimmed.slice(subjectMatch[0].length) : trimmed).trim();
  return { subject, body: body || trimmed };
}

/** Lead recipient from extract step JSON/text or workflow instance input. */
export function pickLeadRecipientEmail(
  extractAgentOutput: string | undefined,
  inputPayloadJson: Record<string, unknown> | undefined,
): string | undefined {
  if (inputPayloadJson) {
    for (const key of ['email', 'leadEmail', 'recipientEmail', 'to']) {
      const v = inputPayloadJson[key];
      if (typeof v === 'string' && v.includes('@')) return v.trim().toLowerCase();
    }
    const fromInput = inferHitlReviewersFromTexts([JSON.stringify(inputPayloadJson)]);
    if (fromInput[0]) return fromInput[0];
  }
  if (extractAgentOutput?.trim()) {
    const raw = extractAgentOutput.trim();
    const jsonish = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    try {
      const j = JSON.parse(jsonish) as Record<string, unknown>;
      if (typeof j.email === 'string' && j.email.includes('@')) return j.email.trim().toLowerCase();
    } catch {
      /* fall through */
    }
    const fromExtract = inferHitlReviewersFromTexts([raw]);
    if (fromExtract[0]) return fromExtract[0];
  }
  return undefined;
}

export function buildLeadEmailSendStepConfig(ctx: {
  draftText?: string;
  to?: string;
}): { sendEmail: LeadEmailSendConfig } | undefined {
  const to = ctx.to?.trim();
  const draft = ctx.draftText?.trim();
  if (!to || !draft) return undefined;
  const { subject, body } = parseEmailDraftFromAgentOutput(draft);
  return { sendEmail: { to, subject, body } };
}

export function isLeadEmailSendStep(
  step: { stepId: string; agentId?: string },
  definitionKey?: string,
): boolean {
  if (step.agentId?.trim() === WM_LEAD_EMAIL_SEND_AGENT_ID) return true;
  if (step.stepId === 'send_email') return true;
  if (definitionKey === 'lead-email' && /send.*email/i.test(step.stepId)) return true;
  return false;
}

export type LeadEmailSendEnrichableStep = {
  stepId: string;
  kind: string;
  agentId?: string;
  task?: { instructions?: string; details?: unknown };
};

/** Ensure **`send_email`** (and similar) steps use the real SMTP agent, not LLM-only simulation. */
export function enrichCompiledGraphLeadEmailSendSteps<T extends { steps: LeadEmailSendEnrichableStep[] }>(
  graph: T,
): T {
  const steps = graph.steps.map((step) => {
    if (!isLeadEmailSendStep(step)) return step;
    return {
      ...step,
      agentId: step.agentId ?? WM_LEAD_EMAIL_SEND_AGENT_ID,
      task:
        step.task ??
        ({
          instructions:
            'Send the approved email draft to the lead recipient via SMTP. Do not claim sent without delivery.',
        } as const),
    };
  });
  return { ...graph, steps };
}

export function resolveLeadEmailSendConfig(
  stepConfig: Record<string, unknown> | undefined,
): LeadEmailSendConfig | { error: string } {
  if (!stepConfig || typeof stepConfig !== 'object') {
    return { error: 'missing_stepConfig' };
  }
  const raw = stepConfig.sendEmail;
  const parsed = leadEmailSendConfigSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.message };
  }
  return parsed.data;
}

export function leadEmailBodyToHtml(body: string): string {
  const escaped = body
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return `<div style="white-space:pre-wrap;font-family:inherit;line-height:1.6;">${escaped.replace(/\r?\n/g, '<br>\n')}</div>`;
}
