import { GoogleGenAI } from '@google/genai';

const VERTEX_TRUE = 'true';

let cachedClient: GoogleGenAI | null = null;

export function isVertexAIModeEnabled(): boolean {
  return process.env.GOOGLE_GENAI_USE_VERTEXAI?.toLowerCase() === VERTEX_TRUE;
}

export function canUseGemini(): boolean {
  if (isVertexAIModeEnabled()) {
    return Boolean(
      process.env.GOOGLE_CLOUD_PROJECT?.trim() && process.env.GOOGLE_CLOUD_LOCATION?.trim(),
    );
  }
  return Boolean(resolveGoogleApiKey());
}

function resolveGoogleApiKey(): string | undefined {
  return (
    process.env.GOOGLE_AI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    undefined
  );
}

function buildClient(): GoogleGenAI {
  if (isVertexAIModeEnabled()) {
    if (!process.env.GOOGLE_CLOUD_PROJECT || !process.env.GOOGLE_CLOUD_LOCATION) {
      throw new Error(
        'GOOGLE_CLOUD_PROJECT and GOOGLE_CLOUD_LOCATION are required when GOOGLE_GENAI_USE_VERTEXAI=true',
      );
    }
    return new GoogleGenAI({});
  }

  const apiKey = resolveGoogleApiKey();
  if (!apiKey) {
    throw new Error(
      'GOOGLE_AI_API_KEY (or GOOGLE_API_KEY / GEMINI_API_KEY) is required when Vertex is not enabled',
    );
  }
  return new GoogleGenAI({ apiKey });
}

export function createGoogleGenAIClient(): GoogleGenAI {
  if (!cachedClient) {
    cachedClient = buildClient();
  }
  return cachedClient;
}

export function resetGoogleGenAIClientCache() {
  cachedClient = null;
}
