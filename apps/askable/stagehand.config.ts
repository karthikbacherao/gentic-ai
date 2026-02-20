/**
 * Stagehand Configuration Reference
 * 
 * NOTE: Stagehand V3 doesn't use a separate config file.
 * Configuration is passed directly to the Stagehand constructor.
 * 
 * This file serves as documentation/reference for Stagehand V3 configuration options.
 * 
 * Example usage:
 * ```typescript
 * import { Stagehand } from '@browserbasehq/stagehand';
 * 
 * const stagehand = new Stagehand({
 *   env: 'LOCAL', // or 'BROWSERBASE'
 *   model: 'google/gemini-2.0-flash-exp', // or 'openai/gpt-4o', etc.
 *   // API keys are auto-loaded from environment variables
 * });
 * 
 * await stagehand.init();
 * ```
 */

// Stagehand V3 Configuration Options Reference:
// 
// Required:
// - env: 'LOCAL' | 'BROWSERBASE' - Environment to run in
// 
// Optional:
// - model: string - LLM model in format 'provider/model-name'
//   Examples: 'google/gemini-2.0-flash-exp', 'openai/gpt-4o', 'anthropic/claude-3-5-sonnet-20241022'
// - apiKey: string - Browserbase API key (only if env is 'BROWSERBASE')
// - projectId: string - Browserbase project ID (only if env is 'BROWSERBASE')
// - verbose: 0 | 1 | 2 - Logging verbosity (0=errors, 1=info, 2=debug)
// - domSettleTimeout: number - DOM settlement timeout in ms
// 
// API Keys (auto-loaded from environment):
// - OPENAI_API_KEY - For OpenAI models
// - ANTHROPIC_API_KEY - For Anthropic models
// - GOOGLE_GENERATIVE_AI_API_KEY or GEMINI_API_KEY - For Google models
// - And others based on provider

export const stagehandConfigExample = {
  env: (process.env.STAGEHAND_ENV as 'LOCAL' | 'BROWSERBASE') || 'LOCAL',
  model: process.env.STAGEHAND_LLM_MODEL || 'openai/gpt-4o',
  // API keys are loaded automatically from environment variables
};
