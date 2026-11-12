import { canUseGemini } from '@/lib/founder-fit/parse/google-genai-client';
import { createGeminiDeepResearchProvider } from '@/lib/ideation/research/providers/gemini-deep-research';
import { stubResearchProvider } from '@/lib/ideation/research/providers/stub';
import type { ResearchProvider } from '@/lib/ideation/research/types';

/** Resolve Stage 2 secondary research provider (reuses Ideation ResearchProvider interface). */
export function resolveMarketResearchProvider(options?: {
  depth?: 'standard' | 'deep';
}): ResearchProvider {
  const forced =
    process.env.LAUNCHOS_MARKET_RESEARCH_PROVIDER?.trim() ||
    process.env.LAUNCHOS_IDEATION_RESEARCH_PROVIDER?.trim();
  if (forced === 'stub') return stubResearchProvider;
  if (forced === 'gemini_deep_research') {
    return createGeminiDeepResearchProvider({ depth: options?.depth || 'deep' });
  }
  if (canUseGemini()) {
    return createGeminiDeepResearchProvider({ depth: options?.depth || 'deep' });
  }
  return stubResearchProvider;
}
