import { isVertexAIModeEnabled } from '@/lib/founder-fit/parse/google-genai-client';
import { geminiHypothesisProvider } from './gemini-provider';
import { stubHypothesisProvider } from './stub-provider';
import type { HypothesisGenerationProvider } from './types';

function hasGeminiCredentials(): boolean {
  if (isVertexAIModeEnabled()) {
    return Boolean(process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT);
  }
  return Boolean(
    process.env.GOOGLE_AI_API_KEY ||
      process.env.GOOGLE_API_KEY ||
      process.env.GEMINI_API_KEY,
  );
}

/**
 * Resolve Phase 5 generation provider.
 * - LAUNCHOS_HYPOTHESIS_PROVIDER=stub|gemini forces selection
 * - Default: gemini when credentials exist, else stub (CI / local)
 */
export function resolveHypothesisProvider(): HypothesisGenerationProvider {
  const raw = (process.env.LAUNCHOS_HYPOTHESIS_PROVIDER || '').toLowerCase().trim();
  if (raw === 'stub') return stubHypothesisProvider;
  if (raw === 'gemini') return geminiHypothesisProvider;
  if (hasGeminiCredentials()) return geminiHypothesisProvider;
  return stubHypothesisProvider;
}
