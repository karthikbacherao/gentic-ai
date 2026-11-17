import { isVertexAIModeEnabled } from '@/lib/founder-fit/parse/google-genai-client';
import { createGeminiMvpProvider } from './gemini-provider';
import { createStubMvpProvider } from './stub-provider';
import type { MvpScopingProvider } from './types';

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
 * Resolve Phase 7.1 generation provider.
 * - LAUNCHOS_MVP_PROVIDER=stub|gemini forces selection
 * - Default: gemini when credentials exist, else stub
 */
export function resolveMvpProvider(): MvpScopingProvider {
  const raw = (process.env.LAUNCHOS_MVP_PROVIDER || '').toLowerCase().trim();
  if (raw === 'stub') return createStubMvpProvider();
  if (raw === 'gemini') return createGeminiMvpProvider();
  if (hasGeminiCredentials()) return createGeminiMvpProvider();
  return createStubMvpProvider();
}
