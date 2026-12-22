# Knowledge Service

A comprehensive AI-powered knowledge indexing and search service
built with Next.js, Trigger.dev, Firecrawl, and Supabase. This
service discovers, scrapes, and indexes website and file content,
then projects that corpus into a tenant-scoped knowledge graph for
grounded retrieval.

**Live product:** [ks.gentic.in/knowledge-graph](https://ks.gentic.in/knowledge-graph)

## Knowledge Graph

The knowledge graph is the organizational memory layer for Gentic
agents. Knowledge Source ingests documents and website pages into
Supabase chunks and vectors, then Workflow Manager processors
project a Redis graph of nodes and edges. Query paths combine
vector seeds with graph activation so agents can answer from
authorized tenant knowledge.

Shared graph logic lives in
[`packages/lib/src/gentic/kg`](../../packages/lib/src/gentic/kg/README.md).
Runtime processors, reconstruct, and query APIs live in this app.
The operator dashboard is at `/knowledge-graph`, with region and
node detail pages at `/region/[id]` and `/node/[id]`.

Local dashboard: `http://localhost:3050/knowledge-graph`

### Current state

Phase 1 path is live: ingest handoff, post-ingest processors,
Redis graph, hybrid KaaS query, and reconstruct. The table below
is the current product state. The living spec matrix is in
[§E.2.1](../askable/docs/architecture-voice-led-agents/Askable-Platform-Phase-1-Build-Plan.md#e2-knowledge-graph-implementation-status).

| Area | Status | Current state |
|------|--------|---------------|
| Live dashboard | Partial | Overview, query, region, and node pages are live at [ks.gentic.in/knowledge-graph](https://ks.gentic.in/knowledge-graph). Curator tools, HITL review, and schema editor are pending. |
| Graph store | Complete | Tenant-scoped Redis `KnowledgeNode` / `KnowledgeEdge` store, separate from Agent Memory. |
| Ingest projection | Complete | `knowledge.graph.project` mints `source_document` and `source_chunk` nodes after corpus ingest. |
| Post-ingest processors | Partial | Tag, NER/RE, regions, and link inference run on ingest. Derivations cover summary, fact, insight, and community summary. Learnings, application, Q&A, and gap nodes are pending. |
| Regions | Partial | One region per source document, with `community_summary`. Community detection and regional digests are pending. |
| Hybrid retrieval | Complete | `/api/kaas/query` and `/api/knowledge-graph/query` combine pgvector seeds with graph activation. |
| Query authorization | Partial | Collection and document-class scope is enforced at query time. Per-region and node-level policy is pending. |
| Reconstruct | Complete | Tenant graph can be rebuilt from Supabase corpus, vectors, and schema. |
| Publication gates | Complete | Quality gates block publication when required processors are incomplete. |
| Explainability | Partial | Query plan stores classification and profile. Full seed, expansion, and provenance traces are pending. |
| Advanced GraphRAG | Pending | Knowledge triggers, HNSW/ANN indexes, schema sweeps, and Mem-to-knowledge promotion are not implemented. |

### Related docs

- [KG module guide](../../packages/lib/src/gentic/kg/README.md)
- [Ingestion + KG runbook](./README-INGESTION-KG-RUNBOOK.md)
- [B4 organizational knowledge design](../askable/docs/architecture-voice-led-agents/design-docs/B4-Organizational-Knowledge-Architecture-Design.md)
- [Phase 1 build plan](../askable/docs/architecture-voice-led-agents/Askable-Platform-Phase-1-Build-Plan.md)

## 🚀 Features

- **Multi-tenant Architecture**: Complete tenant isolation with `tenantId` scoping
- **Automated Website Discovery**: Uses Firecrawl to discover all pages on a website
- **Background Processing**: Reliable job processing with Trigger.dev
- **Vector Search**: Advanced vector search with configurable ranking and filtering
- **Reranker Support**: Optional reranking for improved search result quality
- **BM25 Full-Text Search**: Hybrid search combining vector and BM25 algorithms
- **Multiple AI Providers**: Support for both OpenAI and Google Generative AI embeddings
- **Configurable Indexing**: Customizable chunking, filtering, and content processing
- **Real-time Dashboard**: Material-UI interface with search, configuration, and analytics
- **Weekly Rescan**: Automatic discovery of new pages on existing websites
- **RESTful API**: Complete API for integration with other services
- **Error Handling**: Robust error handling with retry mechanisms
- **Scalable**: Built to handle large websites with thousands of pages

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Next.js App   │    │  Trigger.dev    │    │   Supabase      │
│                 │    │                 │    │                 │
│  - Dashboard    │───▶│  - Background   │───▶│  - PostgreSQL   │
│  - API Routes   │    │    Jobs         │    │  - Vector Store │
│  - Auth         │    │  - Scheduling   │    │  - RPC Functions│
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Firecrawl     │    │  Gentic.in      │    │    OpenAI       │
│                 │    │                 │    │                 │
│  - Web Crawling │    │  - Content      │    │  - Embeddings   │
│  - URL Discovery│    │    Scraping     │    │  - Text         │
│  - Link Analysis│    │  - Markdown     │    │    Processing   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 📋 Prerequisites

- Node.js 18+ 
- PostgreSQL database (Supabase recommended)
- Trigger.dev account
- Firecrawl API key
- OpenAI API key
- Gentic.in API access

## 🛠️ Installation

### 1. Clone and Install Dependencies

```bash
cd apps/knowledge-service
npm install
```

### 2. Environment Setup

Create a `.env.local` file in the project root:

```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/knowledge_service"
DIRECT_URL="postgresql://username:password@localhost:5432/knowledge_service"

# Trigger.dev
TRIGGER_API_KEY="your_trigger_api_key_here"
TRIGGER_SECRET_KEY="your_trigger_secret_key_here"

# Firecrawl
FIRECRAWL_API_KEY="your_firecrawl_api_key_here"

# Supabase
SUPABASE_URL="your_supabase_url_here"
SUPABASE_SERVICE_KEY="your_supabase_service_key_here"

# AI Providers (choose one or both)
# OpenAI (for embeddings)
OPENAI_API_KEY="your_openai_api_key_here"

# Google Generative AI (for embeddings)
GOOGLE_AI_API_KEY="your_google_ai_api_key_here"

# Embedding Provider Selection (optional - auto-detected if not set)
# EMBEDDING_PROVIDER="openai"  # or "google"
# GOOGLE_EMBEDDING_MODEL="gemini-embedding-2"  # default when unset
# GOOGLE_EMBEDDING_OUTPUT_DIMENSIONALITY="3072"  # optional: 128-3072

# Gentic Scraper API
GENTIC_SCRAPER_URL="https://gentic.in/scrape-page"
```

### 3. Database Setup

#### Enable Vector Extension
In your Supabase SQL editor, run:
```sql
CREATE EXTENSION vector;
```

#### Generate Prisma Client
```bash
npx prisma generate
```

#### Run Database Migrations
```bash
npx prisma db push
```

#### Create RPC Function for Document Upserts
Create this function in your Supabase database:

```sql
CREATE OR REPLACE FUNCTION upsert_documents(documents jsonb)
RETURNS void AS $$
BEGIN
  INSERT INTO "Document" (id, content, embedding, metadata, "tenantId", "urlId", "websiteId", "createdAt", "updatedAt")
  SELECT 
    gen_random_uuid()::text,
    doc->>'content',
    (doc->'embedding')::vector(1536),
    doc->'metadata',
    doc->>'tenant_id',
    doc->>'url_id',
    doc->>'website_id',
    NOW(),
    NOW()
  FROM jsonb_array_elements(documents) AS doc
  ON CONFLICT ("urlId", "content") DO UPDATE SET
    embedding = EXCLUDED.embedding,
    metadata = EXCLUDED.metadata,
    "updatedAt" = NOW();
END;
$$ LANGUAGE plpgsql;
```

### 4. Trigger.dev Setup

#### Initialize Trigger.dev
```bash
npx trigger.dev@beta init
```

#### Configure Trigger.dev
Create `trigger.config.ts` in the project root:

```typescript
import type { TriggerConfig } from "@trigger.dev/sdk/v3";

export const config: TriggerConfig = {
  project: "knowledge-service",
  logLevel: "info",
  retries: {
    enabledInDev: true,
    default: {
      maxAttempts: 3,
      minTimeoutInMs: 1000,
      maxTimeoutInMs: 10000,
      factor: 2,
    },
  },
  dependenciesToBundle: [
    "firecrawl",
    "langchain",
    "@supabase/supabase-js",
  ],
};
```

### 4. AI Provider Configuration

The service supports both OpenAI and Google Generative AI for creating embeddings. You can configure which provider to use:

#### Option 1: Auto-detection (Recommended)
- Set both `OPENAI_API_KEY` and `GOOGLE_AI_API_KEY`
- The service will automatically use OpenAI if both are available
- If only one is set, it will use that provider

#### Option 2: Manual Selection
- Set `EMBEDDING_PROVIDER="openai"` or `EMBEDDING_PROVIDER="google"`
- Set the corresponding API key

#### Provider Comparison
| Feature | OpenAI | Google AI |
|---------|--------|-----------|
| Model | text-embedding-3-small | text-embedding-004 |
| Dimensions | 1536 | 768 |
| Max Tokens | 8192 | 2048 |
| Batch Support | Yes | Sequential |
| Cost | Pay per token | Pay per request |

### 5. Start Development Servers

#### Start Next.js App
```bash
npm run dev
```

#### Start Trigger.dev Dev Server
```bash
npx trigger.dev@beta dev
```

## 🔍 Search Features

### Vector Search
The Knowledge Service provides advanced vector search capabilities with multiple ranking methods and filtering options:

#### Search Methods
- **Similarity Search**: Pure vector similarity matching
- **Hybrid Search**: Combines similarity with content analysis
- **Relevance Search**: Keyword matching combined with similarity

#### Filtering Options
- **Website/URL Filtering**: Search within specific websites or URLs
- **Date Range Filtering**: Filter by content creation date
- **Provider Filtering**: Filter by AI provider used for embeddings
- **Content Length Filtering**: Filter by chunk size

#### Ranking and Boosting
- **Recency Boost**: Boost recently created content
- **Popularity Boost**: Boost frequently accessed content
- **Custom Scoring**: Configurable scoring algorithms

### Search API
```bash
# Basic search
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -d '{
    "query": "machine learning",
    "tenantId": "tenant-123",
    "limit": 10,
    "threshold": 0.7
  }'

# Advanced search with filters
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -d '{
    "query": "artificial intelligence",
    "tenantId": "tenant-123",
    "rankingMethod": "hybrid",
    "boostRecent": true,
    "groupByUrl": true,
    "websiteIds": ["website1", "website2"]
  }'

# Search with reranker and BM25
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -d '{
    "query": "deep learning algorithms",
    "tenantId": "tenant-123",
    "enableReranker": true,
    "enableBM25": true,
    "bm25Weight": 0.4,
    "rerankerConfig": {
      "method": "hybrid-score",
      "topK": 100
    }
  }'
```

## ⚙️ Configuration Features

### Indexing Configuration
Customize how content is processed and indexed:

#### Chunking Parameters
- **Chunk Size**: Control the size of text chunks (100-5000 characters)
- **Chunk Overlap**: Set overlap between chunks (0-1000 characters)
- **Separators**: Define text splitting separators
- **Length Filters**: Set minimum and maximum chunk lengths

#### Content Processing
- **HTML Removal**: Strip HTML tags for cleaner text
- **Markdown Processing**: Handle markdown formatting
- **Metadata Extraction**: Extract titles, descriptions, keywords
- **Link Extraction**: Extract and process links
- **Image Processing**: Handle image references

#### Quality Filters
- **Word Count Limits**: Set minimum and maximum word counts
- **Empty Chunk Removal**: Remove empty or whitespace-only chunks
- **Duplicate Detection**: Remove duplicate content chunks
- **Language Detection**: Automatic language detection and filtering

### Configuration API
```bash
# Get current configuration
curl http://localhost:3000/api/config/indexing?tenantId=tenant-123

# Update configuration
curl -X POST http://localhost:3000/api/config/indexing \
  -H "Content-Type: application/json" \
  -d '{
    "tenantId": "tenant-123",
    "config": {
      "chunkSize": 1200,
      "chunkOverlap": 250,
      "minChunkLength": 100
    }
  }'

# Get recommendations for content type
curl "http://localhost:3000/api/config/indexing?tenantId=tenant-123&action=recommendations&contentType=webpage"
```

### Reranker Configuration
Optional reranking step for improved search result quality:

#### Reranker Methods
- **Cross-Encoder**: Advanced neural reranking (placeholder for future implementation)
- **BM25 Boost**: Combines BM25 scoring with vector similarity
- **Hybrid Score**: Combines multiple scoring factors with configurable weights
- **Custom Weights**: User-defined weight combinations for different scoring factors

#### Configuration Options
```bash
# Get reranker configuration
curl "http://localhost:3000/api/config/reranker?tenantId=tenant-123"

# Update reranker configuration
curl -X POST http://localhost:3000/api/config/reranker \
  -H "Content-Type: application/json" \
  -d '{
    "tenantId": "tenant-123",
    "config": {
      "enabled": true,
      "method": "hybrid-score",
      "topK": 100,
      "boostFactors": {
        "recency": 0.1,
        "popularity": 0.05,
        "contentLength": 0.02
      }
    }
  }'
```

### BM25 Full-Text Search
Hybrid search combining vector similarity with BM25 full-text search:

#### BM25 Parameters
- **K1**: Term frequency saturation parameter (0.5-3.0)
- **B**: Length normalization parameter (0-1)
- **Weight**: Weight relative to vector search (0-1)
- **Field Boosting**: Different weights for title, content, and metadata

#### Configuration Options
```bash
# Get BM25 configuration
curl "http://localhost:3000/api/config/bm25?tenantId=tenant-123"

# Update BM25 configuration
curl -X POST http://localhost:3000/api/config/bm25 \
  -H "Content-Type: application/json" \
  -d '{
    "tenantId": "tenant-123",
    "config": {
      "enabled": true,
      "k1": 1.5,
      "b": 0.8,
      "weight": 0.4,
      "boostFields": {
        "title": 2.0,
        "content": 1.0,
        "metadata": 1.5
      }
    }
  }'
```

### Dashboard Configuration
The dashboard provides intuitive controls for:
- **Search Configuration**: Adjust search parameters and filters
- **Reranker Settings**: Configure reranking methods and parameters
- **BM25 Settings**: Configure full-text search parameters
- **Indexing Settings**: Modify chunking and processing options
- **AI Provider Management**: Switch between OpenAI and Google AI
- **Analytics**: View search and indexing statistics

## 📚 API Documentation

### Base URL
```
http://localhost:3000/api
```

### Authentication
All API endpoints require proper authentication. Include the `tenantId` in request headers or body as appropriate.

### Endpoints

#### Websites

##### Create Website
```http
POST /api/websites
Content-Type: application/json

{
  "url": "https://example.com",
  "tenantId": "tenant-123"
}
```

**Response:**
```json
{
  "success": true,
  "websiteId": "cm1234567890",
  "message": "Website indexing job queued successfully"
}
```

##### List Websites
```http
GET /api/websites?tenantId=tenant-123
```

**Response:**
```json
{
  "success": true,
  "websites": [
    {
      "id": "cm1234567890",
      "url": "https://example.com",
      "tenantId": "tenant-123",
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-01-15T10:30:00Z",
      "discoveredUrls": [
        {
          "id": "url1234567890",
          "url": "https://example.com/page1",
          "status": "INDEXED",
          "isEnabled": true,
          "lastIndexed": "2024-01-15T10:35:00Z"
        }
      ]
    }
  ]
}
```

##### Reindex Website
```http
POST /api/websites/{websiteId}/reindex
```

**Response:**
```json
{
  "success": true,
  "message": "Website reindexing job queued successfully"
}
```

#### URLs

##### Toggle URL Status
```http
PATCH /api/urls/{urlId}/toggle
Content-Type: application/json

{
  "isEnabled": false
}
```

**Response:**
```json
{
  "success": true,
  "url": {
    "id": "url1234567890",
    "url": "https://example.com/page1",
    "isEnabled": false,
    "status": "INDEXED"
  },
  "message": "URL disabled successfully"
}
```

##### Reindex URL
```http
POST /api/urls/{urlId}/reindex
```

**Response:**
```json
{
  "success": true,
  "message": "URL reindexing job queued successfully"
}
```

### Error Responses

All endpoints return consistent error responses:

```json
{
  "success": false,
  "error": "Error message",
  "details": [] // Optional: validation errors
}
```

**HTTP Status Codes:**
- `200` - Success
- `202` - Accepted (job queued)
- `400` - Bad Request
- `404` - Not Found
- `500` - Internal Server Error

## 🔄 Background Jobs

### Job Types

#### 1. Website Indexing (`index-website`)
**Trigger:** When a new website is added
**Process:**
1. Discovers all URLs using Firecrawl
2. Stores discovered URLs in database
3. Triggers individual URL processing jobs

#### 2. URL Processing (`process-single-url`)
**Trigger:** For each discovered URL
**Process:**
1. Updates URL status to PROCESSING
2. Scrapes content using Gentic.in API
3. Splits content into chunks using LangChain
4. Creates embeddings using OpenAI
5. Stores chunks and embeddings in Supabase
6. Updates URL status to INDEXED

#### 3. Weekly Rescan (`weekly-rescan`)
**Trigger:** Every Sunday at midnight (cron)
**Process:**
1. Fetches all websites
2. Discovers new URLs for each website
3. Triggers processing for new URLs

### Job Statuses

- `DISCOVERED` - URL found but not yet processed
- `PROCESSING` - Currently being scraped and indexed
- `INDEXED` - Successfully processed and stored
- `ERROR` - Processing failed

## 🗄️ Database Schema

### Website
```sql
CREATE TABLE "Website" (
  "id" TEXT PRIMARY KEY,
  "url" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "createdAt" TIMESTAMP DEFAULT NOW(),
  "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX "Website_tenantId_idx" ON "Website"("tenantId");
```

### DiscoveredUrl
```sql
CREATE TABLE "DiscoveredUrl" (
  "id" TEXT PRIMARY KEY,
  "url" TEXT NOT NULL,
  "status" "IndexingStatus" DEFAULT 'DISCOVERED',
  "isEnabled" BOOLEAN DEFAULT true,
  "lastIndexed" TIMESTAMP,
  "tenantId" TEXT NOT NULL,
  "websiteId" TEXT NOT NULL,
  FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE
);

CREATE UNIQUE INDEX "DiscoveredUrl_websiteId_url_key" ON "DiscoveredUrl"("websiteId", "url");
CREATE INDEX "DiscoveredUrl_tenantId_idx" ON "DiscoveredUrl"("tenantId");
```

### Document
```sql
CREATE TABLE "Document" (
  "id" TEXT PRIMARY KEY,
  "content" TEXT NOT NULL,
  "embedding" vector(1536),
  "metadata" JSONB,
  "tenantId" TEXT NOT NULL,
  "urlId" TEXT NOT NULL,
  "websiteId" TEXT NOT NULL,
  "createdAt" TIMESTAMP DEFAULT NOW(),
  "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX "Document_tenantId_idx" ON "Document"("tenantId");
CREATE INDEX "Document_urlId_idx" ON "Document"("urlId");
CREATE INDEX "Document_websiteId_idx" ON "Document"("websiteId");
```

## 🎨 Dashboard Usage

### Adding a Website
1. Navigate to the dashboard
2. Enter the website URL in the "Add New Website" section
3. Click "Add Website"
4. The system will automatically discover and index all pages

### Managing URLs
- **View Status**: See the indexing status of each URL
- **Toggle**: Enable/disable specific URLs for indexing
- **Reindex**: Manually trigger reindexing of individual URLs
- **Bulk Actions**: Reindex entire websites

### Monitoring
- Real-time status updates
- Error logging and debugging
- Performance metrics
- Job queue monitoring

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `DIRECT_URL` | Direct PostgreSQL connection | Yes |
| `TRIGGER_API_KEY` | Trigger.dev API key | Yes |
| `TRIGGER_SECRET_KEY` | Trigger.dev secret key | Yes |
| `FIRECRAWL_API_KEY` | Firecrawl API key | Yes |
| `SUPABASE_URL` | Supabase project URL | Yes |
| `SUPABASE_SERVICE_KEY` | Supabase service role key | Yes |
| `OPENAI_API_KEY` | OpenAI API key for embeddings | Yes |
| `GENTIC_SCRAPER_URL` | Gentic.in scraper endpoint | Yes |

### Trigger.dev Configuration

```typescript
// trigger.config.ts
export const config: TriggerConfig = {
  project: "knowledge-service",
  logLevel: "info",
  retries: {
    enabledInDev: true,
    default: {
      maxAttempts: 3,
      minTimeoutInMs: 1000,
      maxTimeoutInMs: 10000,
      factor: 2,
    },
  },
  dependenciesToBundle: [
    "firecrawl",
    "langchain",
    "@supabase/supabase-js",
  ],
};
```

## 🚀 Deployment

### 1. Build the Application
```bash
npm run build
```

### 2. Deploy to Vercel
```bash
npx vercel --prod
```

### 3. Deploy Trigger.dev Jobs
```bash
npx trigger.dev@beta deploy
```

### 4. Set Production Environment Variables
Configure all environment variables in your deployment platform.

### 5. Configure Webhooks
Set the Trigger.dev webhook URL in your deployment:
```
https://your-domain.com/api/trigger
```

## 🔍 Monitoring and Debugging

### Trigger.dev Dashboard
- Monitor job execution
- View logs and errors
- Retry failed jobs
- Performance analytics

### Database Monitoring
- Query performance
- Index usage
- Storage utilization
- Connection pooling

### Application Logs
- Next.js application logs
- API request/response logs
- Error tracking
- Performance metrics

## 🛡️ Security Considerations

### Multi-tenancy
- All operations are scoped by `tenantId`
- Database queries include tenant filtering
- API endpoints validate tenant ownership

### Authentication
- Implement proper authentication middleware
- Validate JWT tokens or session cookies
- Authorize tenant access

### Data Protection
- Environment variables for all secrets
- Encrypted database connections
- Secure API endpoints

### Rate Limiting
- Implement rate limiting for API endpoints
- Throttle background job processing
- Monitor resource usage

## 🔧 Troubleshooting

### Common Issues

#### 1. Trigger.dev Jobs Not Running
- Check API key configuration
- Verify webhook URL is accessible
- Check job registration in dashboard

#### 2. Database Connection Issues
- Verify DATABASE_URL format
- Check network connectivity
- Validate credentials

#### 3. Embedding Generation Fails
- Verify OpenAI API key
- Check rate limits
- Validate content length

#### 4. Firecrawl Errors
- Check API key validity
- Verify website accessibility
- Review rate limits

### Debug Commands

```bash
# Check Prisma connection
npx prisma db pull

# View Trigger.dev logs
npx trigger.dev@beta dev --verbose

# Test API endpoints
curl -X POST http://localhost:3000/api/websites \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com","tenantId":"test-tenant"}'
```

## 📈 Performance Optimization

### Database
- Use appropriate indexes
- Optimize queries
- Monitor connection pooling
- Regular maintenance

### Background Jobs
- Batch processing where possible
- Implement job queuing
- Monitor resource usage
- Scale workers as needed

### Caching
- Cache frequently accessed data
- Implement Redis for session storage
- Use CDN for static assets

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the troubleshooting section
- Review the API documentation
- Contact the development team

---

**Built with ❤️ using Next.js, Trigger.dev, Firecrawl, and Supabase**