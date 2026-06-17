/**
 * Tenant-scoped playground text chat — uses agent configuration + Gemini.
 */

import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { z } from 'zod';
import prisma from '@repo/database';
import { isGenticAuthFailure, requireGenticAdminSession } from '@/lib/gentic/admin/route-auth';
import { buildAgentSystemPrompt } from '@/lib/gentic/playground/build-agent-system-prompt';
import { getPlaygroundGeminiApiKey, getPlaygroundGeminiModel } from '@/lib/gentic/playground/gemini-api-key';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const chatSchema = z.object({
  agentId: z.string().min(1),
  message: z.string().min(1).max(16_000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'agent']),
        text: z.string().max(16_000),
      }),
    )
    .max(40)
    .optional(),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const parsed = chatSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: 'Invalid chat body' }, { status: 400 });
  }

  const agent = await prisma.askbAgent.findFirst({
    where: { id: parsed.data.agentId, tenantId: auth.tenantId },
    select: { id: true, name: true, configuration: true, status: true },
  });

  if (!agent) {
    return NextResponse.json({ success: false, error: 'Agent not found' }, { status: 404 });
  }

  const apiKey = getPlaygroundGeminiApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        success: false,
        error:
          'No Gemini API key configured. Set GEMINI_API_KEY, GOOGLE_GENERATIVE_AI_API_KEY, or WORKFLOW_MANAGER_GEMINI_API_KEY.',
      },
      { status: 503 },
    );
  }

  const config =
    agent.configuration && typeof agent.configuration === 'object'
      ? (agent.configuration as Record<string, unknown>)
      : null;

  const systemInstruction = buildAgentSystemPrompt(agent.name, config);
  const history = parsed.data.history ?? [];
  const transcript = history
    .slice(-20)
    .map((m) => `${m.role === 'user' ? 'User' : 'Agent'}: ${m.text}`)
    .join('\n');

  const prompt = transcript
    ? `${transcript}\nUser: ${parsed.data.message}\nAgent:`
    : `User: ${parsed.data.message}\nAgent:`;

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: getPlaygroundGeminiModel(),
      systemInstruction,
    });
    const result = await model.generateContent(prompt);
    const text = result.response.text()?.trim() ?? '';

    if (!text) {
      return NextResponse.json(
        { success: false, error: 'Model returned an empty response' },
        { status: 502 },
      );
    }

    return NextResponse.json({
      success: true,
      text,
      agentId: agent.id,
      model: getPlaygroundGeminiModel(),
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Gemini request failed';
    return NextResponse.json({ success: false, error: message }, { status: 502 });
  }
}
