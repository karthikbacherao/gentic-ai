import { canUseGemini } from '@/lib/founder-fit/parse/google-genai-client';
import { createGeminiDeepResearchProvider } from '@/lib/ideation/research/providers/gemini-deep-research';
import { stubResearchProvider } from '@/lib/ideation/research/providers/stub';
import type { ResearchProvider } from '@/lib/ideation/research/types';

export function resolveResearchProvider(options?: {
  depth?: 'standard' | 'deep';
}): ResearchProvider {
  const forced = process.env.LAUNCHOS_IDEATION_RESEARCH_PROVIDER?.trim();
  if (forced === 'stub') return stubResearchProvider;
  if (forced === 'gemini_deep_research') {
    return createGeminiDeepResearchProvider({ depth: options?.depth });
  }
  if (canUseGemini()) {
    return createGeminiDeepResearchProvider({ depth: options?.depth });
  }
  return stubResearchProvider;
}
