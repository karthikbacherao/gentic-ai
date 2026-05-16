import {
  leadEmailBodyToHtml,
  resolveLeadEmailSendConfig,
  type WorkflowDispatchPayload,
} from '@repo/lib/gentic/wm';
import { sendEmail } from '@/lib/email';

export type SendLeadEmailFromDispatchResult =
  | { ok: true; sentTo: string[]; subject: string }
  | { ok: false; code: string; message: string };

export async function sendLeadEmailFromDispatch(
  dispatch: Pick<WorkflowDispatchPayload, 'stepConfig'>,
): Promise<SendLeadEmailFromDispatchResult> {
  const parsed = resolveLeadEmailSendConfig(dispatch.stepConfig);
  if ('error' in parsed) {
    return { ok: false, code: 'invalid_send_config', message: parsed.error };
  }

  const html = leadEmailBodyToHtml(parsed.body);

  try {
    await sendEmail({
      to: parsed.to,
      cc: parsed.cc?.length ? parsed.cc : undefined,
      subject: parsed.subject,
      html,
      text: parsed.body,
    });
    return { ok: true, sentTo: [parsed.to], subject: parsed.subject };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return { ok: false, code: 'email_send_failed', message };
  }
}
