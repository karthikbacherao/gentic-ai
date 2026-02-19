# Stagehand E2E Tests

This directory contains E2E tests using Stagehand, an AI-powered browser automation framework.

## Prerequisites

1. **Install Stagehand dependencies:**
   ```bash
   npm install @browserbasehq/stagehand @browserbasehq/sdk playwright zod
   ```

2. **Set up environment variables:**
   
   For local testing (requires Chrome installed):
   ```bash
   OPENAI_API_KEY=your_openai_api_key
   # or
   ANTHROPIC_API_KEY=your_anthropic_api_key
   ```
   
   For cloud testing with Browserbase:
   ```bash
   OPENAI_API_KEY=your_openai_api_key
   BROWSERBASE_API_KEY=your_browserbase_api_key
   BROWSERBASE_PROJECT_ID=your_project_id
   ```

3. **Ensure the dev server is running:**
   ```bash
   npm run dev:next
   ```

## Running Stagehand Tests

### Run a specific Stagehand test:
```bash
npm run test:e2e:stagehand
```

### Run with Vitest directly:
```bash
npx vitest run e2e/regression/critical/widget-voice-interaction-stagehand.spec.ts
```

### Run in watch mode:
```bash
npx vitest watch e2e/regression/critical/widget-voice-interaction-stagehand.spec.ts
```

## Differences from Playwright Tests

Stagehand tests use AI to interact with pages, making them:
- **More resilient** to UI changes (AI can adapt to new selectors)
- **Easier to write** (describe what you want in natural language)
- **More expensive** (requires LLM API calls)
- **Potentially slower** (AI processing time)

## Test Structure

Stagehand tests use the `agent.execute()` pattern:
```typescript
const agent = stagehand.agent({
  systemPrompt: 'Your test context',
});

await agent.execute('Natural language instruction');
```

This allows tests to be written in plain English, making them more maintainable and easier to understand.
