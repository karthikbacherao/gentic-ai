/**
 * **`GET /api/wm/hitl/resolve`** — Approve/deny links from HITL reviewer email.
 * Posts **`HITL_RESOLVED`** to Workflow Manager and shows a simple HTML result page.
 */

import { NextRequest, NextResponse } from 'next/server';

import { resolveWmHitl, resolveWorkflowManagerClientConfig } from '@/lib/wm/hitl-agent';

export const runtime = 'nodejs';

function resultHtml(title: string, body: string, ok: boolean): string {
  const color = ok ? '#16a34a' : '#dc2626';
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${title}</title></head>
<body style="font-family:system-ui,sans-serif;max-width:480px;margin:48px auto;padding:24px;">
  <h1 style="color:${color}">${title}</h1>
  <p>${body}</p>
</body></html>`;
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const tenantId = sp.get('tenantId')?.trim() ?? '';
  const instanceId = sp.get('instanceId')?.trim() ?? '';
  const stepId = sp.get('stepId')?.trim() ?? '';
  const resumeToken = sp.get('resumeToken')?.trim() ?? '';
  const approvedRaw = sp.get('approved')?.trim().toLowerCase();

  if (!tenantId || !instanceId || !stepId || !resumeToken) {
    return new NextResponse(
      resultHtml('Invalid link', 'Missing required query parameters.', false),
      { status: 400, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    );
  }

  if (approvedRaw !== 'true' && approvedRaw !== 'false') {
    return new NextResponse(
      resultHtml('Invalid link', 'approved must be true or false.', false),
      { status: 400, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    );
  }

  const approved = approvedRaw === 'true';
  const wm = resolveWorkflowManagerClientConfig();
  if (!wm) {
    return new NextResponse(
      resultHtml(
        'Server misconfiguration',
        'WORKFLOW_MANAGER_BASE_URL is not configured on Askable.',
        false,
      ),
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    );
  }

  const result = await resolveWmHitl({
    tenantId,
    instanceId,
    stepId,
    resumeToken,
    approved,
    workflowManagerBaseUrl: wm.baseUrl,
    workflowManagerBearer: wm.bearer,
  });

  if (result.ok === false) {
    return new NextResponse(
      resultHtml(
        'Could not record decision',
        `${result.message} (${result.code})`,
        false,
      ),
      {
        status: result.status && result.status < 500 ? result.status : 502,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      },
    );
  }

  const title = approved ? 'Approved' : 'Denied';
  const body = approved
    ? 'Your approval was recorded. The workflow will continue to the next step.'
    : 'Your denial was recorded. The workflow instance will stop at this step.';

  return new NextResponse(resultHtml(title, body, approved), {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
