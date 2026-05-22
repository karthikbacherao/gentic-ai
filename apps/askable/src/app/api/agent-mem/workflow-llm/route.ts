/**
 * **`POST /api/agent-mem/workflow-llm`**
 *
 * AgentMem / agent-runtime call this via **`AGENT_MEM_WORKFLOW_LLM_PROVIDER_URL`**
 * with **`Authorization: Bearer <AGENT_MEM_API_TOKEN>`** (same shared secret as
 * **`apps/agent-mem`** API). Returns **`{ text: string }`** for memory workflow
 * LLM triggers (derived summaries: at most two paragraphs + optional action items).
 */

import { NextRequest, NextResponse } from 'next/server';

import { completeAgentMemWorkflowLlm } from '@/lib/agent-mem-workflow-llm';
import { createLogger } from '@/lib/utils/logger';

export const runtime = 'nodejs';

const logger = createLogger('api-agent-mem-workflow-llm');

function extractBearer(request: NextRequest): string | null {

  const raw = request.headers.get('authorization');
  if (!raw) {
    return null;
  }

  const m = raw.match(/^Bearer\s+(.+)$/i);
  const token = m?.[1]?.trim();
  return token || null;

}

function unauthorized(): NextResponse {

  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

}

export async function POST(request: NextRequest) {

  const expected = process.env.AGENT_MEM_API_TOKEN?.trim();
  if (!expected) {
    logger.warn('workflow_llm.misconfigured', {
      reason: 'AGENT_MEM_API_TOKEN unset',
    });
    return NextResponse.json(
      { error: 'Server misconfiguration: AGENT_MEM_API_TOKEN not set' },
      { status: 503 },
    );
  }

  const bearer = extractBearer(request);
  if (!bearer || bearer !== expected) {
    return unauthorized();
  }

  let body: unknown;

  try {
    body = await request.json();
  }
  catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Body must be a JSON object' }, { status: 400 });
  }

  const o = body as Record<string, unknown>;
  const tenantId = typeof o.tenantId === 'string' ? o.tenantId.trim() : '';
  const userPrompt = typeof o.userPrompt === 'string' ? o.userPrompt.trim() : '';
  const purpose =
    o.purpose === 'distillation' || o.purpose === 'derivation' || o.purpose === 'wm_step'
      ? o.purpose
      : null;

  if (!tenantId || !userPrompt || !purpose) {
    return NextResponse.json(
      {
        error:
          'tenantId (string), userPrompt (string), purpose (distillation|derivation|wm_step) required',
      },
      { status: 400 },
    );
  }

  try {
    const text = await completeAgentMemWorkflowLlm({
      tenantId,
      traceId: typeof o.traceId === 'string' ? o.traceId : undefined,
      purpose,
      modelId: typeof o.modelId === 'string' ? o.modelId : undefined,
      systemPrompt: typeof o.systemPrompt === 'string' ? o.systemPrompt : undefined,
      userPrompt,
      temperature: typeof o.temperature === 'number' ? o.temperature : undefined,
      maxOutputChars:
        typeof o.maxOutputChars === 'number' ? o.maxOutputChars : undefined,
      tools: Array.isArray(o.tools) ? (o.tools as never) : undefined,
      toolContext:
        o.toolContext && typeof o.toolContext === `object`
          ? (o.toolContext as never)
          : undefined,
    });

    return NextResponse.json({ text });

  }

  catch (e) {

    const message = e instanceof Error ? e.message : String(e);
    logger.error('workflow_llm.failed', { tenantId, message });

    if (message.includes('GOOGLE_GENERATIVE_AI_API_KEY') || message.includes('GEMINI_API_KEY')) {
      return NextResponse.json(
        { error: 'LLM not configured on Askable (missing Gemini API key)' },
        { status: 503 },
      );
    }

    return NextResponse.json({ error: 'Generation failed' }, { status: 500 });

  }

}
