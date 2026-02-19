# Stagehand Dependency Issue

## Problem

When running the Stagehand test, we encounter the following error:

```
Error [ERR_REQUIRE_ESM]: require() of ES Module /node_modules/p-retry/index.js 
from /node_modules/@google/genai/dist/node/index.cjs not supported.
```

## Root Cause

This is a dependency compatibility issue within Stagehand's dependencies:
- `@browserbasehq/stagehand` depends on `@google/genai`
- `@google/genai` uses CommonJS (`require()`) to import `p-retry`
- `p-retry` is an ES module and cannot be imported with `require()`

This is a known issue with the `@google/genai` package when used in certain Node.js environments.

## Workarounds

### Option 1: Use a Different LLM Provider (Recommended)

Since the issue is with `@google/genai`, try using a different LLM provider that doesn't have this dependency:

```bash
# Use Anthropic instead
export ANTHROPIC_API_KEY=your_key
export STAGEHAND_LLM_PROVIDER=anthropic
npm run test:e2e:stagehand
```

### Option 2: Update Dependencies

Try updating Stagehand and related packages:

```bash
npm update @browserbasehq/stagehand @google/genai
```

### Option 3: Use Node.js with Experimental Flags

Try running with Node.js experimental module flags:

```bash
node --experimental-loader ./node_modules/@browserbasehq/stagehand/dist/index.js e2e/regression/critical/widget-voice-interaction-stagehand.mjs
```

### Option 4: Use Playwright Test Instead

The Playwright version of the test (`widget-voice-interaction.spec.ts`) works perfectly and doesn't have this dependency issue. Consider using that for now:

```bash
npm run test:e2e
```

## Status

- ✅ Test file created: `widget-voice-interaction-stagehand.mjs`
- ✅ Configuration created: `stagehand.config.ts`
- ✅ Documentation created: `LLM-PROVIDERS.md`, `SETUP-STAGEHAND.md`
- ❌ Runtime issue: Dependency conflict prevents execution

## Next Steps

1. **Report to Stagehand**: This appears to be a bug in Stagehand's dependencies
2. **Use Playwright test**: The Playwright version works and covers the same functionality
3. **Try different LLM**: Use Anthropic or another provider that doesn't trigger the Google GenAI dependency

## Related Files

- Test file: `widget-voice-interaction-stagehand.mjs`
- Config: `stagehand.config.ts`
- Documentation: `LLM-PROVIDERS.md`, `SETUP-STAGEHAND.md`
