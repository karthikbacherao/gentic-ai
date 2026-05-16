/** Catalog agent that sends the approved lead email via Askable SMTP (not LLM simulation). */
export const WM_LEAD_EMAIL_SEND_AGENT_ID = 'askable.wm_lead_email' as const;

export const WM_LEAD_EMAIL_DRAFT_STEP_ID = 'draft_email' as const;
export const WM_LEAD_EMAIL_EXTRACT_STEP_ID = 'extract_lead_data' as const;
