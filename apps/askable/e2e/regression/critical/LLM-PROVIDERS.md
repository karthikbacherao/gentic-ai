# Stagehand LLM Provider Guide

Stagehand supports a wide range of LLM providers. This guide helps you choose and configure the right one for your tests.

## Supported Providers

### Primary Providers

#### 1. **OpenAI** (Default)
- **Models**: GPT-4o, GPT-4 Turbo, GPT-3.5 Turbo
- **Best for**: General purpose, high quality
- **Cost**: Medium-High
- **Speed**: Fast
- **Setup**:
  ```bash
  export OPENAI_API_KEY=sk-...
  export STAGEHAND_LLM_PROVIDER=openai
  export STAGEHAND_LLM_MODEL=gpt-4o  # optional
  ```

#### 2. **Anthropic (Claude)**
- **Models**: Claude 3.5 Sonnet, Claude 3 Haiku, Claude 3 Opus
- **Best for**: Complex reasoning, long context
- **Cost**: Medium-High
- **Speed**: Medium
- **Setup**:
  ```bash
  export ANTHROPIC_API_KEY=sk-ant-...
  export STAGEHAND_LLM_PROVIDER=anthropic
  export STAGEHAND_LLM_MODEL=claude-3-5-sonnet-20241022  # optional
  ```

#### 3. **Google (Gemini)** ⭐ Recommended
- **Models**: Gemini 2.0 Flash, Gemini 1.5 Pro, Gemini 1.5 Flash
- **Best for**: Speed and cost efficiency
- **Cost**: Low-Medium
- **Speed**: Very Fast
- **Setup**:
  ```bash
  export GOOGLE_API_KEY=...
  # OR
  export GEMINI_API_KEY=...
  export STAGEHAND_LLM_PROVIDER=google
  export STAGEHAND_LLM_MODEL=gemini-2.0-flash-exp  # optional
  ```

#### 4. **Azure OpenAI**
- **Models**: Same as OpenAI (GPT-4, GPT-3.5)
- **Best for**: Enterprise deployments, compliance
- **Cost**: Medium-High
- **Speed**: Fast
- **Setup**:
  ```bash
  export AZURE_OPENAI_API_KEY=...
  export AZURE_OPENAI_ENDPOINT=https://...
  export STAGEHAND_LLM_PROVIDER=azure
  ```

### Additional Providers

#### 5. **xAI (Grok)**
- **Models**: Grok-2, Grok-beta
- **Best for**: Alternative to OpenAI
- **Setup**:
  ```bash
  export XAI_API_KEY=...
  export STAGEHAND_LLM_PROVIDER=xai
  ```

#### 6. **DeepSeek**
- **Models**: DeepSeek-V2, DeepSeek-Coder
- **Best for**: Cost-effective alternative
- **Cost**: Low
- **Setup**:
  ```bash
  export DEEPSEEK_API_KEY=...
  export STAGEHAND_LLM_PROVIDER=deepseek
  ```

#### 7. **Perplexity**
- **Models**: Perplexity Sonar, Llama 3.1 Sonar
- **Best for**: Real-time information
- **Setup**:
  ```bash
  export PERPLEXITY_API_KEY=...
  export STAGEHAND_LLM_PROVIDER=perplexity
  ```

#### 8. **Ollama** (Local)
- **Models**: Llama 3, Mistral, CodeLlama, etc.
- **Best for**: Local development, privacy, no API costs
- **Cost**: Free (runs locally)
- **Speed**: Depends on hardware
- **Setup**:
  ```bash
  # Install Ollama first: https://ollama.ai
  export OLLAMA_BASE_URL=http://localhost:11434
  export STAGEHAND_LLM_PROVIDER=ollama
  export STAGEHAND_LLM_MODEL=llama3  # or mistral, codellama, etc.
  ```

#### 9. **Cerebras**
- **Models**: Llama 3, Mistral, etc.
- **Best for**: High-performance inference
- **Setup**:
  ```bash
  export CEREBRAS_API_KEY=...
  export STAGEHAND_LLM_PROVIDER=cerebras
  ```

#### 10. **Groq**
- **Models**: Llama 3, Mixtral, Gemma
- **Best for**: Ultra-fast inference
- **Speed**: Very Fast
- **Setup**:
  ```bash
  export GROQ_API_KEY=...
  export STAGEHAND_LLM_PROVIDER=groq
  ```

#### 11. **Mistral**
- **Models**: Mistral Large, Mistral Medium, Mistral Small
- **Best for**: European alternative, good performance
- **Setup**:
  ```bash
  export MISTRAL_API_KEY=...
  export STAGEHAND_LLM_PROVIDER=mistral
  ```

## Provider Comparison

| Provider | Cost | Speed | Quality | Best Use Case |
|----------|------|-------|---------|---------------|
| Google Gemini | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | **Recommended**: Fast, cheap, good quality |
| OpenAI GPT-4o | ⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | High quality, general purpose |
| Anthropic Claude | ⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ | Complex reasoning, long context |
| Groq | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | Ultra-fast inference |
| Ollama | ⭐⭐⭐⭐⭐ | ⭐⭐ | ⭐⭐⭐ | Local development, privacy |
| DeepSeek | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐ | Cost-effective alternative |

## Vercel AI SDK/Gateway

Stagehand also supports **any LLM** via Vercel AI SDK or Vercel AI Gateway, allowing you to use providers not listed above.

## Configuration Examples

### Example 1: Use Google Gemini (Recommended)
```bash
export GOOGLE_API_KEY=your_key
export STAGEHAND_LLM_PROVIDER=google
npm run test:e2e:stagehand
```

### Example 2: Use Local Ollama
```bash
# First, install and run Ollama with a model:
# ollama pull llama3

export OLLAMA_BASE_URL=http://localhost:11434
export STAGEHAND_LLM_PROVIDER=ollama
export STAGEHAND_LLM_MODEL=llama3
npm run test:e2e:stagehand
```

### Example 3: Use Anthropic Claude
```bash
export ANTHROPIC_API_KEY=your_key
export STAGEHAND_LLM_PROVIDER=anthropic
npm run test:e2e:stagehand
```

## Recommendations

- **For CI/CD**: Use **Google Gemini** (fast, cheap, reliable)
- **For Development**: Use **Ollama** (free, local, private)
- **For Production**: Use **OpenAI GPT-4o** or **Anthropic Claude** (highest quality)
- **For Speed**: Use **Groq** or **Google Gemini**
- **For Cost**: Use **Ollama** (free) or **DeepSeek** (very cheap)

## Troubleshooting

If a provider doesn't work:
1. Check API key is set correctly
2. Verify `STAGEHAND_LLM_PROVIDER` matches the provider name
3. Check provider's API status
4. Review Stagehand logs for specific errors
5. Try a different provider as fallback
