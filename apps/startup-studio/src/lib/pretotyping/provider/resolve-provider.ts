import { createStubPretotypingProvider } from './stub-provider';
import type { PretotypingGenerationProvider } from './types';

/**
 * Model-agnostic resolver. Gemini wiring can land later; stub is day-1 default
 * so demos and tests stay deterministic without API keys.
 */
export function resolvePretotypingProvider(): PretotypingGenerationProvider {
  return createStubPretotypingProvider();
}
