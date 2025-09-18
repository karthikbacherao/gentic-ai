# AI Provider Support Update

## 🎯 Overview

Added support for switching between OpenAI and Google Generative AI for embedding generation in the Knowledge Service. This provides flexibility in choosing the AI provider based on cost, performance, and specific requirements.

## ✨ New Features

### 1. Multiple AI Provider Support
- **OpenAI**: text-embedding-3-small model (1536 dimensions)
- **Google Generative AI**: embedding-001 model (768 dimensions)
- **Auto-detection**: Automatically selects available provider
- **Manual selection**: Override with `EMBEDDING_PROVIDER` environment variable

### 2. Enhanced Embeddings Service
- Updated `src/lib/services/embeddings.ts` with provider abstraction
- Support for both single and batch embedding generation
- Provider-specific validation and error handling
- Token count tracking (where available)

### 3. Configuration Management
- New configuration utility: `src/lib/config/ai-provider.ts`
- Runtime provider switching capability
- Configuration validation and status checking
- Available provider detection

### 4. API Endpoints
- `GET /api/config/ai-provider` - Get current configuration and status
- `POST /api/config/ai-provider` - Switch AI provider

### 5. Dashboard Integration
- AI Provider Configuration section in the dashboard
- Real-time provider switching
- Configuration status display
- Provider capability indicators

## 🔧 Technical Changes

### Database Schema Updates
```sql
-- Added provider field to Document table
ALTER TABLE "Document" ADD COLUMN provider TEXT;
CREATE INDEX "Document_provider_idx" ON "Document"("provider");
```

### Environment Variables
```env
# AI Providers (choose one or both)
OPENAI_API_KEY="your_openai_api_key_here"
GOOGLE_AI_API_KEY="your_google_ai_api_key_here"

# Embedding Provider Selection (optional - auto-detected if not set)
EMBEDDING_PROVIDER="openai"  # or "google"
```

### New Dependencies
```json
{
  "@google/generative-ai": "^0.24.1"
}
```

## 📊 Provider Comparison

| Feature | OpenAI | Google AI |
|---------|--------|-----------|
| **Model** | text-embedding-3-small | embedding-001 |
| **Dimensions** | 1536 | 768 |
| **Max Tokens** | 8192 | 2048 |
| **Batch Support** | Yes (up to 100 per request) | Sequential processing |
| **Cost Model** | Pay per token | Pay per request |
| **Rate Limits** | Higher limits | More restrictive |
| **Performance** | Faster batch processing | Good for single requests |

## 🚀 Usage

### Automatic Provider Selection
```typescript
// The service automatically detects and uses available providers
const embedding = await createEmbedding("Your text here")
console.log(`Generated using ${embedding.provider}`)
```

### Manual Provider Selection
```typescript
// Set environment variable
process.env.EMBEDDING_PROVIDER = "google"

// Or use the configuration utility
import { switchAIProvider } from '@/lib/config/ai-provider'
await switchAIProvider('google')
```

### API Usage
```bash
# Get current configuration
curl -X GET http://localhost:3000/api/config/ai-provider

# Switch to Google AI
curl -X POST http://localhost:3000/api/config/ai-provider \
  -H "Content-Type: application/json" \
  -d '{"provider": "google"}'
```

## 🔄 Migration Guide

### For Existing Deployments

1. **Update Environment Variables**
   ```bash
   # Add Google AI key (optional)
   echo "GOOGLE_AI_API_KEY=your_key_here" >> .env.local
   
   # Or set specific provider
   echo "EMBEDDING_PROVIDER=openai" >> .env.local
   ```

2. **Update Database Schema**
   ```bash
   npx prisma db push
   ```

3. **Update RPC Function**
   ```sql
   -- Run the updated upsert_documents function
   -- (See DEPLOYMENT.md for the complete SQL)
   ```

4. **Restart Services**
   ```bash
   npm run dev
   npx trigger.dev@beta dev
   ```

### For New Deployments

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Configure Environment**
   ```bash
   npm run setup
   # Edit .env.local with your API keys
   ```

3. **Start Services**
   ```bash
   npm run dev
   npx trigger.dev@beta dev
   ```

## 🛡️ Security Considerations

### API Key Management
- Store API keys securely in environment variables
- Use different keys for different environments
- Rotate keys regularly
- Monitor API usage and costs

### Provider Selection
- Default to OpenAI when both providers are available
- Validate provider availability before switching
- Handle provider failures gracefully
- Log provider usage for monitoring

## 📈 Performance Considerations

### OpenAI (Recommended for High Volume)
- Use for batch processing
- Better for large-scale operations
- Higher rate limits
- More expensive per token

### Google AI (Cost-Effective)
- Use for smaller operations
- Good for cost-sensitive applications
- Sequential processing required
- Lower cost per request

## 🔍 Monitoring and Debugging

### Configuration Status
```bash
# Check environment variables
npm run env:check

# Check AI provider status
curl http://localhost:3000/api/config/ai-provider
```

### Logging
- Provider selection is logged
- Embedding generation includes provider info
- Error messages specify the provider used
- Performance metrics track provider usage

## 🧪 Testing

### Unit Tests
```bash
# Test embedding generation
npm test -- --testNamePattern="embeddings"

# Test provider switching
npm test -- --testNamePattern="ai-provider"
```

### Integration Tests
```bash
# Test with different providers
EMBEDDING_PROVIDER=openai npm test
EMBEDDING_PROVIDER=google npm test
```

## 📚 Documentation Updates

### Updated Files
- `README.md` - Added AI provider configuration section
- `API.md` - Added configuration API endpoints
- `DEPLOYMENT.md` - Updated RPC function and environment variables
- `DEVELOPMENT.md` - Added provider-specific development notes

### New Files
- `AI-PROVIDER-UPDATE.md` - This update summary
- `src/lib/config/ai-provider.ts` - Configuration utility
- `src/app/api/config/ai-provider/route.ts` - API endpoints

## 🎉 Benefits

### For Developers
- **Flexibility**: Choose the best provider for your use case
- **Cost Control**: Switch providers based on budget constraints
- **Reliability**: Fallback options if one provider fails
- **Performance**: Optimize for your specific workload

### For Users
- **Transparency**: See which provider is being used
- **Control**: Switch providers through the dashboard
- **Monitoring**: Track provider performance and costs
- **Reliability**: Better uptime with multiple providers

## 🔮 Future Enhancements

### Planned Features
- **Cost Tracking**: Monitor costs per provider
- **Performance Metrics**: Compare provider performance
- **Auto-failover**: Automatic switching on provider failure
- **Custom Models**: Support for custom embedding models
- **Hybrid Approach**: Use different providers for different content types

### Potential Providers
- **Anthropic**: Claude embeddings
- **Cohere**: Cohere embeddings
- **Hugging Face**: Open-source models
- **Azure OpenAI**: Microsoft's OpenAI service

---

## 🚀 Quick Start

1. **Install the update**
   ```bash
   npm install
   ```

2. **Configure providers**
   ```bash
   # Add your API keys to .env.local
   OPENAI_API_KEY="your_key"
   GOOGLE_AI_API_KEY="your_key"
   ```

3. **Start the service**
   ```bash
   npm run dev
   ```

4. **Access the dashboard**
   - Open http://localhost:3000
   - View AI Provider Configuration section
   - Switch between providers as needed

---

**Last Updated:** 2024-01-15  
**Version:** 1.1.0  
**Status:** Production Ready
