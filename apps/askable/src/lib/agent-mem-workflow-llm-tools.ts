/**
 * WM step Gemini tool loop with Askable integration tool-dispatch (H28).
 */

import { GoogleGenAI } from '@google/genai';
import prisma from '@repo/database';
import type { IntegrationToolDispatchRequest } from '@repo/integrations/skills';
import type { AgentToolDeclaration } from '@repo/lib/gentic/registry';
import type { WmIntegrationToolContextPayload } from '@repo/lib/gentic/mem';
import type { WorkflowLlmInboundBody } from '@/lib/agent-mem-workflow-llm';

import { createLogger } from '@/lib/utils/logger';
import { getIntegrationPullSyncStack } from '@/lib/integrations/pull-sync-stack';

const logger = createLogger('agent-mem-workflow-llm-tools');

const MAX_TOOL_ROUNDS = 8;

function getIntegrationStack() {
  return getIntegrationPullSyncStack();
}

type GeminiFunctionCallPart = {
  id?: string;
  name?: string;
  args?: Record<string, unknown>;
};

function resolveGeminiApiKey(): string | null {
  const k =
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim();
  return k || null;
}

function resolveGeminiModel(requested?: string): string {
  const fallback = process.env.GEMINI_MODEL?.trim() || `gemini-2.5-flash`;
  const raw = requested?.trim();
  if (!raw) {
    return fallback;
  }
  if (/^[a-zA-Z0-9._-]{1,128}$/.test(raw)) {
    return raw;
  }
  return fallback;
}

function toFunctionDeclarations(
  tools: AgentToolDeclaration[],
): Array<{ name: string; description?: string; parameters?: unknown }> {
  return tools.map((tool) => ({
    name: tool.name,
    description: tool.description,
    parameters: tool.parameters ?? { type: `object`, properties: {} },
  }));
}

function extractFunctionCalls(result: unknown): GeminiFunctionCallPart[] {
  const r = result as {
    functionCalls?: GeminiFunctionCallPart[];
    candidates?: Array<{
      content?: {
        parts?: Array<{
          functionCall?: { name?: string; args?: Record<string, unknown> };
          function_call?: { name?: string; args?: Record<string, unknown> };
        }>;
      };
    }>;
  };

  if (Array.isArray(r?.functionCalls) && r.functionCalls.length > 0) {
    return r.functionCalls;
  }

  const parts = r?.candidates?.[0]?.content?.parts ?? [];
  const calls: GeminiFunctionCallPart[] = [];
  for (const part of parts) {
    const fc = part.functionCall ?? part.function_call;
    if (fc?.name) {
      calls.push({
        id: fc.name,
        name: fc.name,
        args: fc.args ?? {},
      });
    }
  }
  return calls;
}

function extractTextFromResult(result: unknown): string {
  const r = result as {
    text?: string;
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  if (typeof r?.text === `string` && r.text.trim()) {
    return r.text.trim();
  }
  const parts = r?.candidates?.[0]?.content?.parts ?? [];
  return parts
    .map((p) => (typeof p.text === `string` ? p.text : ``))
    .filter(Boolean)
    .join(`\n`)
    .trim();
}

function enrichToolArgs(
  args: Record<string, unknown>,
  ctx: WmIntegrationToolContextPayload,
): Record<string, unknown> {
  const out = { ...args };
  if (
    (out.connectionId === undefined || out.connectionId === null ||
      (typeof out.connectionId === `string` && !out.connectionId.trim())) &&
    ctx.connectionId
  ) {
    out.connectionId = ctx.connectionId;
  }
  return out;
}

async function dispatchIntegrationTool(
  toolName: string,
  args: Record<string, unknown>,
  ctx: WmIntegrationToolContextPayload,
): Promise<unknown> {
  const request: IntegrationToolDispatchRequest = {
    tenantId: ctx.tenantId,
    toolName,
    args: enrichToolArgs(args, ctx),
    connectionId:
      typeof args.connectionId === `string`
        ? args.connectionId
        : ctx.connectionId,
    correlationId: ctx.correlationId,
    wmInstanceId: ctx.wmInstanceId,
    wmStepId: ctx.wmStepId,
  };
  const result = await getIntegrationStack().toolDispatcher.dispatch(request);
  return result.result;
}

/**
 * Runs WM step with Gemini function calling; executes tools via in-process tool-dispatch.
 */
export async function completeAgentMemWorkflowLlmWithTools(
  input: WorkflowLlmInboundBody,
  tools: AgentToolDeclaration[],
  toolContext: WmIntegrationToolContextPayload,
): Promise<string> {
  const apiKey = resolveGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      `Set GOOGLE_GENERATIVE_AI_API_KEY or GEMINI_API_KEY for workflow LLM`,
    );
  }

  const model = resolveGeminiModel(input.modelId);
  const cap = Math.min(Math.max(200, input.maxOutputChars ?? 4096), 16_000);
  const genAI = new GoogleGenAI({ apiKey });
  const functionDeclarations = toFunctionDeclarations(tools);

  const formatRules = [
    `Formatting:`,
    `- Complete the workflow step task using tools when needed.`,
    `- Return a concise final summary for the workflow step after tools succeed.`,
    `- Do not invent integration results—use tool outputs.`,
  ].join(`\n`);

  const systemText = [input.systemPrompt?.trim(), formatRules]
    .filter(Boolean)
    .join(`\n\n`);

  type ContentTurn = {
    role: `user` | `model`;
    parts: Array<
      | { text: string }
      | { functionCall: { name: string; args: Record<string, unknown> } }
      | {
          functionResponse: {
            name: string;
            response: Record<string, unknown>;
          };
        }
    >;
  };

  const history: ContentTurn[] = [
    {
      role: `user`,
      parts: [{ text: input.userPrompt.trim() }],
    },
  ];

  for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
    const result = await genAI.models.generateContent({
      model,
      contents: [
        ...(systemText
          ? [{ role: `user` as const, parts: [{ text: systemText }] }]
          : []),
        ...history,
      ],
      config: {
        temperature:
          typeof input.temperature === `number` ? input.temperature : 0.3,
        maxOutputTokens: Math.min(4096, Math.max(512, Math.ceil(cap / 2))),
        tools: [{ functionDeclarations }],
      },
    });

    const calls = extractFunctionCalls(result);
    if (calls.length === 0) {
      let text = extractTextFromResult(result);
      if (!text) {
        throw new Error(`Workflow LLM returned no text after tool loop`);
      }
      if (text.length > cap) {
        text = `${text.slice(0, cap - 1).trim()}…`;
      }
      return text;
    }

    const modelParts: ContentTurn[`parts`] = [];
    const responseParts: ContentTurn[`parts`] = [];

    for (const call of calls) {
      const name = call.name?.trim();
      if (!name) {
        continue;
      }
      const args =
        call.args && typeof call.args === `object` ? call.args : {};
      modelParts.push({ functionCall: { name, args } });

      let toolResult: unknown;
      try {
        toolResult = await dispatchIntegrationTool(name, args, toolContext);
        logger.info(`workflow_llm.tool_ok`, {
          tenantId: toolContext.tenantId,
          toolName: name,
          stepId: toolContext.wmStepId,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        logger.warn(`workflow_llm.tool_error`, {
          tenantId: toolContext.tenantId,
          toolName: name,
          message,
        });
        toolResult = { error: message };
      }
      const responsePayload: Record<string, unknown> =
        toolResult !== null &&
        typeof toolResult === `object` &&
        !Array.isArray(toolResult)
          ? (toolResult as Record<string, unknown>)
          : { output: toolResult };
      responseParts.push({
        functionResponse: { name, response: responsePayload },
      });
    }

    if (modelParts.length === 0) {
      break;
    }

    history.push({ role: `model`, parts: modelParts });
    history.push({ role: `user`, parts: responseParts });
  }

  throw new Error(
    `Workflow LLM tool loop exceeded ${MAX_TOOL_ROUNDS} rounds`,
  );
}
