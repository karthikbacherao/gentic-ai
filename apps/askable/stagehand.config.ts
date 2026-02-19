/**
 * Stagehand Configuration
 * 
 * Configuration for Stagehand AI-powered browser automation tests
 */

import { defineConfig } from '@browserbasehq/stagehand';

export default defineConfig({
  // Use local browser by default, set to 'BROWSERBASE' for cloud
  env: process.env.STAGEHAND_ENV || 'LOCAL',
  
  // Browserbase credentials (only needed if env is 'BROWSERBASE')
  apiKey: process.env.BROWSERBASE_API_KEY,
  projectId: process.env.BROWSERBASE_PROJECT_ID,
  
  // LLM provider configuration
  // Supported providers: 'openai', 'anthropic', 'google', 'azure', 'xai', 'deepseek', 
  // 'perplexity', 'ollama', 'cerebras', 'groq', 'mistral'
  // Defaults to OpenAI if OPENAI_API_KEY is set
  // Stagehand also supports any LLM via Vercel AI SDK/Gateway
  llm: {
    provider: process.env.STAGEHAND_LLM_PROVIDER || 'openai',
    // API key - set based on provider:
    // OpenAI: OPENAI_API_KEY
    // Anthropic: ANTHROPIC_API_KEY
    // Google: GOOGLE_API_KEY or GEMINI_API_KEY
    // Azure: AZURE_OPENAI_API_KEY
    // xAI: XAI_API_KEY
    // DeepSeek: DEEPSEEK_API_KEY
    // Perplexity: PERPLEXITY_API_KEY
    // Ollama: OLLAMA_API_KEY (or base URL)
    // Cerebras: CEREBRAS_API_KEY
    // Groq: GROQ_API_KEY
    // Mistral: MISTRAL_API_KEY
    apiKey: process.env.OPENAI_API_KEY || 
            process.env.ANTHROPIC_API_KEY || 
            process.env.GOOGLE_API_KEY ||
            process.env.GEMINI_API_KEY,
    // Model selection (optional - provider-specific defaults apply)
    // Examples:
    // OpenAI: 'gpt-4o', 'gpt-4-turbo', 'gpt-3.5-turbo'
    // Anthropic: 'claude-3-5-sonnet-20241022', 'claude-3-haiku-20240307'
    // Google: 'gemini-2.0-flash-exp', 'gemini-1.5-pro'
    // model: process.env.STAGEHAND_LLM_MODEL,
  },
  
  // Browser settings
  browser: {
    headless: process.env.CI === 'true',
    viewport: {
      width: 1280,
      height: 720,
    },
  },
  
  // Test settings
  test: {
    timeout: 60000, // 60 seconds timeout for tests
  },
});
