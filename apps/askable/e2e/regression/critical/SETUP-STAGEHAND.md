# Setting Up Stagehand Tests

## Installation

Install Stagehand and required dependencies:

```bash
cd apps/askable
npm install --save-dev @browserbasehq/stagehand @browserbasehq/sdk playwright zod
```

## Environment Variables

Create a `.env` file or set environment variables:

### LLM Provider Options

Stagehand supports multiple LLM providers. Choose one:

#### OpenAI (default):
```bash
OPENAI_API_KEY=your_openai_api_key_here
STAGEHAND_LLM_PROVIDER=openai
# Optional: STAGEHAND_LLM_MODEL=gpt-4o
```

#### Anthropic (Claude):
```bash
ANTHROPIC_API_KEY=your_anthropic_api_key_here
STAGEHAND_LLM_PROVIDER=anthropic
# Optional: STAGEHAND_LLM_MODEL=claude-3-5-sonnet-20241022
```

#### Google (Gemini) - Recommended for speed/cost:
```bash
GOOGLE_API_KEY=your_google_api_key_here
# OR
GEMINI_API_KEY=your_gemini_api_key_here
STAGEHAND_LLM_PROVIDER=google
# Optional: STAGEHAND_LLM_MODEL=gemini-2.0-flash-exp
```

#### Other Supported Providers:
- **Azure OpenAI**: `AZURE_OPENAI_API_KEY` + `STAGEHAND_LLM_PROVIDER=azure`
- **xAI**: `XAI_API_KEY` + `STAGEHAND_LLM_PROVIDER=xai`
- **DeepSeek**: `DEEPSEEK_API_KEY` + `STAGEHAND_LLM_PROVIDER=deepseek`
- **Perplexity**: `PERPLEXITY_API_KEY` + `STAGEHAND_LLM_PROVIDER=perplexity`
- **Ollama** (local): `OLLAMA_API_KEY` or `OLLAMA_BASE_URL` + `STAGEHAND_LLM_PROVIDER=ollama`
- **Cerebras**: `CEREBRAS_API_KEY` + `STAGEHAND_LLM_PROVIDER=cerebras`
- **Groq**: `GROQ_API_KEY` + `STAGEHAND_LLM_PROVIDER=groq`
- **Mistral**: `MISTRAL_API_KEY` + `STAGEHAND_LLM_PROVIDER=mistral`

### For Cloud Testing (Browserbase):
```bash
OPENAI_API_KEY=your_openai_api_key_here  # or other provider
BROWSERBASE_API_KEY=your_browserbase_api_key_here
BROWSERBASE_PROJECT_ID=your_project_id_here
STAGEHAND_ENV=BROWSERBASE
```

## Running the Test

1. **Start the dev server:**
   ```bash
   npm run dev:next
   ```

2. **Run the Stagehand test:**
   ```bash
   npm run test:e2e:stagehand
   ```

   Or with Vitest directly:
   ```bash
   npx vitest run e2e/regression/critical/widget-voice-interaction-stagehand.spec.ts
   ```

## Test Comparison

### Playwright Test (`widget-voice-interaction.spec.ts`)
- ✅ Fast execution
- ✅ Direct DOM manipulation
- ✅ WebSocket interception
- ❌ Brittle to UI changes (requires specific selectors)
- ❌ More code to maintain

### Stagehand Test (`widget-voice-interaction-stagehand.spec.ts`)
- ✅ Resilient to UI changes (AI adapts)
- ✅ Natural language test descriptions
- ✅ Easier to write and maintain
- ❌ Requires LLM API (costs money)
- ❌ Slower execution (AI processing time)
- ❌ Less control over exact interactions

## When to Use Each

**Use Playwright when:**
- You need fast, deterministic tests
- You want to test specific implementation details
- You need WebSocket/network interception
- Cost is a concern

**Use Stagehand when:**
- UI changes frequently
- You want tests that read like documentation
- You're testing user workflows (not implementation)
- You want AI-powered test maintenance
