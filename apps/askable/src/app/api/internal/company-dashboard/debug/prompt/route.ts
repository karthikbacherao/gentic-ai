import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { WORKFLOW_AI_CONFIG } from '@/lib/config/ai-workflows';

export const dynamic = 'force-dynamic';

function getGenAI(): GoogleGenAI {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) {
    throw new Error('GOOGLE_GENERATIVE_AI_API_KEY not configured');
  }
  return new GoogleGenAI({ apiKey });
}

type WorkflowConfigKey = keyof typeof WORKFLOW_AI_CONFIG;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { workflowConfigKey, prompt } = body || {};

    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        { error: 'prompt is required' },
        { status: 400 }
      );
    }

    const key: WorkflowConfigKey =
      workflowConfigKey && WORKFLOW_AI_CONFIG[workflowConfigKey as WorkflowConfigKey]
        ? (workflowConfigKey as WorkflowConfigKey)
        : 'leadsGeneration';

    const { modelId, generationConfig } = WORKFLOW_AI_CONFIG[key];

    const genAI = getGenAI();

    const result = await genAI.models.generateContent({
      model: modelId,
      contents: prompt,
      generationConfig,
    } as any);

    const outputText =
      (result as any)?.outputText ||
      (result as any)?.candidates?.[0]?.content?.parts
        ?.map((p: any) => p?.text)
        .filter(Boolean)
        .join('\n') ||
      '';

    return NextResponse.json({
      workflowConfigKey: key,
      modelId,
      generationConfig,
      outputText,
      raw: result,
    });
  } catch (error) {
    console.error('[company-dashboard/debug/prompt] error', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

