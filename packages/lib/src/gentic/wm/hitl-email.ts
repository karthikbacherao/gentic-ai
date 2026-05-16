export type HitlApprovalEmailUrls = {
  approveUrl: string;
  denyUrl: string;
};

export type HitlApprovalEmailContent = {
  requestTitle: string;
  summary?: string;
  detailHtml?: string;
  /** Shown in plain-text email when set (usually prior-step draft / **`agentOutput`**). */
  approvalDraft?: string;
  definitionKey?: string;
  definitionVersion?: string;
  instanceId: string;
  stepId: string;
  expiresAt?: string;
};

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Builds approve/deny URLs for **`GET /api/wm/hitl/resolve`** (Askable).
 * Query params carry WM **`HITL_RESOLVED`** credentials (resume token is single-use secret).
 */
export function buildHitlResolveUrls(params: {
  publicBaseUrl: string;
  tenantId: string;
  instanceId: string;
  stepId: string;
  resumeToken: string;
}): HitlApprovalEmailUrls {
  const base = params.publicBaseUrl.replace(/\/+$/, '');
  const q = new URLSearchParams({
    tenantId: params.tenantId,
    instanceId: params.instanceId,
    stepId: params.stepId,
    resumeToken: params.resumeToken,
  });
  return {
    approveUrl: `${base}/api/wm/hitl/resolve?${q.toString()}&approved=true`,
    denyUrl: `${base}/api/wm/hitl/resolve?${q.toString()}&approved=false`,
  };
}

/** HTML approval email with primary approve / deny actions. */
export function buildHitlApprovalEmailHtml(
  urls: HitlApprovalEmailUrls,
  content: HitlApprovalEmailContent,
): string {
  const title = escapeHtml(content.requestTitle);
  const summary = content.summary?.trim()
    ? `<p style="color:#444;line-height:1.6;">${escapeHtml(content.summary.trim())}</p>`
    : '';
  const detail = content.detailHtml?.trim()
    ? `<div style="margin:20px 0;padding:16px;border:1px solid #e5e5e5;border-radius:8px;background:#fafafa;">${content.detailHtml.trim()}</div>`
    : content.approvalDraft?.trim()
      ? `<div style="margin:20px 0;padding:16px;border:1px solid #e5e5e5;border-radius:8px;background:#fafafa;"><h3 style="margin:0 0 8px;font-size:14px;color:#333;">Draft to approve</h3><pre style="white-space:pre-wrap;word-break:break-word;font-family:ui-monospace,Menlo,monospace;font-size:13px;line-height:1.5;margin:0;color:#222;">${escapeHtml(content.approvalDraft.trim())}</pre></div>`
      : '';
  const meta =
    content.definitionKey && content.definitionVersion
      ? `<p style="font-size:12px;color:#888;">Workflow ${escapeHtml(content.definitionKey)} @ ${escapeHtml(content.definitionVersion)} · instance ${escapeHtml(content.instanceId)} · step ${escapeHtml(content.stepId)}</p>`
      : '';
  const expiry = content.expiresAt
    ? `<p style="font-size:12px;color:#888;">Respond before ${escapeHtml(content.expiresAt)} (UTC).</p>`
    : '';

  return [
    '<!DOCTYPE html>',
    '<html>',
    '<head><meta charset="utf-8"><title>',
    title,
    '</title></head>',
    '<body style="font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,sans-serif;line-height:1.5;color:#222;max-width:640px;margin:0 auto;padding:24px;">',
    `<h1 style="font-size:22px;margin:0 0 12px;">${title}</h1>`,
    summary,
    detail,
    meta,
    expiry,
    '<div style="margin:32px 0;text-align:center;">',
    `<a href="${escapeHtml(urls.approveUrl)}" style="display:inline-block;padding:12px 28px;margin:0 8px;background:#16a34a;color:#fff;text-decoration:none;border-radius:6px;font-weight:600;">Approve</a>`,
    `<a href="${escapeHtml(urls.denyUrl)}" style="display:inline-block;padding:12px 28px;margin:0 8px;background:#dc2626;color:#fff;text-decoration:none;border-radius:6px;font-weight:600;">Deny</a>`,
    '</div>',
    '<p style="font-size:12px;color:#999;margin-top:32px;border-top:1px solid #eee;padding-top:16px;">',
    'This message was sent by the Askable Workflow Manager HITL agent. Each button records your decision and continues or stops the workflow.',
    '</p>',
    '</body>',
    '</html>',
  ].join('');
}

/** Plain-text fallback for approval email. */
export function buildHitlApprovalEmailText(
  urls: HitlApprovalEmailUrls,
  content: HitlApprovalEmailContent,
): string {
  const draftBlock = content.approvalDraft?.trim()
    ? ['', '--- Draft to approve ---', content.approvalDraft.trim(), '---', '']
    : [''];
  const lines = [
    content.requestTitle,
    '',
    content.summary?.trim() ?? '',
    ...draftBlock,
    `Approve: ${urls.approveUrl}`,
    `Deny: ${urls.denyUrl}`,
    '',
    `Instance: ${content.instanceId} · Step: ${content.stepId}`,
  ];
  if (content.expiresAt) lines.push(`Expires: ${content.expiresAt}`);
  return lines.filter((l, i, a) => i === 0 || l !== '' || a[i - 1] !== '').join('\n');
}
