import { google } from '@ai-sdk/google';
import { generateText } from 'ai';

export const maxDuration = 30;

const CANDIDATE_MODELS = [
  'gemini-2.0-pro-exp',
  'gemini-2.0-flash-exp',
  'gemini-2.0-flash-lite-preview-02-05',
];

async function generateWithFallback(prompt: string) {
  let lastError: unknown = null;
  for (const modelId of CANDIDATE_MODELS) {
    try {
      const result = await generateText({
        model: google(modelId) as any,
        prompt,
      });
      return { modelId, text: result.text };
    } catch (err) {
      lastError = err;
      // try next model id
    }
  }
  throw lastError ?? new Error('All Gemini models failed');
}

export async function POST(req: Request) {
  const { prompt } = await req.json().catch(() => ({ prompt: '' }));
  const effectivePrompt = prompt || 'Write a vegetarian lasagna recipe for 4 people.';

  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return new Response(
      JSON.stringify({
        modelId: 'demo',
        text: 'Demo: Set GOOGLE_GENERATIVE_AI_API_KEY to get real Gemini responses.',
      }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    );
  }

  try {
    const { modelId, text } = await generateWithFallback(effectivePrompt);
    return new Response(
      JSON.stringify({ modelId, text }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err?.message || 'Generation failed' }),
      { status: 500, headers: { 'content-type': 'application/json' } },
    );
  }
}


