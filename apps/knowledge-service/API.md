# Knowledge Service API Documentation

## Overview

The Knowledge Service API provides endpoints for managing website indexing, URL processing, and content discovery. All operations are multi-tenant and require proper authentication.

## Base URL

```
http://localhost:3000/api
```

## Authentication

All API endpoints require authentication. Include the `tenantId` in request headers or body as appropriate.

### Headers
```
Authorization: Bearer <your-jwt-token>
Content-Type: application/json
X-Tenant-ID: <tenant-id>
```

## Rate Limiting

- **General API**: 100 requests per minute per tenant
- **Website Creation**: 10 requests per minute per tenant
- **Reindexing**: 5 requests per minute per tenant

## Error Responses

All endpoints return consistent error responses:

```json
{
  "success": false,
  "error": "Error message",
  "details": [] // Optional: validation errors
}
```

### HTTP Status Codes

| Code | Description |
|------|-------------|
| 200 | Success |
| 202 | Accepted (job queued) |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 429 | Too Many Requests |
| 500 | Internal Server Error |

---

## Websites API

### Create Website

Creates a new website and starts the indexing process.

```http
POST /api/websites
```

#### Request Body

```json
{
  "url": "https://example.com",
  "tenantId": "tenant-123"
}
```

#### Parameters

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `url` | string | Yes | Website URL to index |
| `tenantId` | string | Yes | Tenant identifier |

#### Response

**Success (202 Accepted)**
```json
{
  "success": true,
  "websiteId": "cm1234567890",
  "message": "Website indexing job queued successfully"
}
```

**Error (400 Bad Request)**
```json
{
  "success": false,
  "error": "Validation error",
  "details": [
    {
      "field": "url",
      "message": "Invalid URL format"
    }
  ]
}
```

#### Example

```bash
curl -X POST http://localhost:3000/api/websites \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your-token" \
  -d '{
    "url": "https://example.com",
    "tenantId": "tenant-123"
  }'
```

---

### List Websites

Retrieves all websites for a specific tenant.

```http
GET /api/websites?tenantId={tenantId}
```

#### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `tenantId` | string | Yes | Tenant identifier |

#### Response

**Success (200 OK)**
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
        },
        {
          "id": "url1234567891",
          "url": "https://example.com/page2",
          "status": "PROCESSING",
          "isEnabled": true,
          "lastIndexed": null
        }
      ]
    }
  ]
}
```

#### Example

```bash
curl -X GET "http://localhost:3000/api/websites?tenantId=tenant-123" \
  -H "Authorization: Bearer your-token"
```

---

### Reindex Website

Re-indexes an entire website by deleting existing documents and re-triggering the indexing process.

```http
POST /api/websites/{websiteId}/reindex
```

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `websiteId` | string | Yes | Website identifier |

#### Response

**Success (202 Accepted)**
```json
{
  "success": true,
  "message": "Website reindexing job queued successfully"
}
```

**Error (404 Not Found)**
```json
{
  "success": false,
  "error": "Website not found"
}
```

#### Example

```bash
curl -X POST http://localhost:3000/api/websites/cm1234567890/reindex \
  -H "Authorization: Bearer your-token"
```

---

## URLs API

### Toggle URL Status

Enables or disables a specific URL for indexing.

```http
PATCH /api/urls/{urlId}/toggle
```

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `urlId` | string | Yes | URL identifier |

#### Request Body

```json
{
  "isEnabled": false
}
```

#### Parameters

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `isEnabled` | boolean | Yes | Whether to enable or disable the URL |

#### Response

**Success (200 OK)**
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

**Error (400 Bad Request)**
```json
{
  "success": false,
  "error": "Validation error",
  "details": [
    {
      "field": "isEnabled",
      "message": "Expected boolean, received string"
    }
  ]
}
```

#### Example

```bash
curl -X PATCH http://localhost:3000/api/urls/url1234567890/toggle \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your-token" \
  -d '{"isEnabled": false}'
```

---

### Reindex URL

Re-indexes a single URL by triggering the processing job.

```http
POST /api/urls/{urlId}/reindex
```

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `urlId` | string | Yes | URL identifier |

#### Response

**Success (202 Accepted)**
```json
{
  "success": true,
  "message": "URL reindexing job queued successfully"
}
```

**Error (404 Not Found)**
```json
{
  "success": false,
  "error": "URL not found"
}
```

**Error (400 Bad Request)**
```json
{
  "success": false,
  "error": "URL is disabled. Enable it first to reindex."
}
```

#### Example

```bash
curl -X POST http://localhost:3000/api/urls/url1234567890/reindex \
  -H "Authorization: Bearer your-token"
```

---

## Trigger.dev Webhook

### Webhook Endpoint

Handles Trigger.dev job callbacks and status updates.

```http
POST /api/trigger
```

#### Headers

```
Content-Type: application/json
X-Trigger-Signature: <signature>
```

#### Request Body

Trigger.dev webhook payload (automatically handled).

#### Response

**Success (200 OK)**
```json
{
  "success": true
}
```

---

## Data Models

### Website

```typescript
interface Website {
  id: string;                    // Unique identifier
  url: string;                   // Website URL
  tenantId: string;              // Tenant identifier
  createdAt: string;             // Creation timestamp (ISO 8601)
  updatedAt: string;             // Last update timestamp (ISO 8601)
  discoveredUrls: DiscoveredUrl[]; // Associated URLs
}
```

### DiscoveredUrl

```typescript
interface DiscoveredUrl {
  id: string;                    // Unique identifier
  url: string;                   // Page URL
  status: IndexingStatus;        // Current processing status
  isEnabled: boolean;            // Whether URL is enabled for indexing
  lastIndexed: string | null;    // Last indexing timestamp (ISO 8601)
  tenantId: string;              // Tenant identifier
  websiteId: string;             // Parent website identifier
}
```

### IndexingStatus

```typescript
enum IndexingStatus {
  DISCOVERED = "DISCOVERED",     // URL found but not processed
  PROCESSING = "PROCESSING",     // Currently being processed
  INDEXED = "INDEXED",           // Successfully processed
  ERROR = "ERROR"                // Processing failed
}
```

---

## Background Jobs

### Website Indexing Job

**Job ID:** `index-website`
**Trigger:** When a new website is created
**Process:**
1. Discovers all URLs using Firecrawl
2. Stores discovered URLs in database
3. Triggers individual URL processing jobs

**Payload:**
```json
{
  "websiteId": "cm1234567890",
  "tenantId": "tenant-123",
  "url": "https://example.com"
}
```

### URL Processing Job

**Job ID:** `process-single-url`
**Trigger:** For each discovered URL
**Process:**
1. Updates URL status to PROCESSING
2. Scrapes content using Gentic.in API
3. Splits content into chunks using LangChain
4. Creates embeddings using OpenAI
5. Stores chunks and embeddings in Supabase
6. Updates URL status to INDEXED

**Payload:**
```json
{
  "urlId": "url1234567890",
  "url": "https://example.com/page1",
  "tenantId": "tenant-123"
}
```

### Weekly Rescan Job

**Job ID:** `weekly-rescan`
**Trigger:** Every Sunday at midnight (cron: `0 0 * * 0`)
**Process:**
1. Fetches all websites
2. Discovers new URLs for each website
3. Triggers processing for new URLs

---

## Search API

### Perform Vector Search

```http
POST /api/search
Content-Type: application/json

{
  "query": "machine learning algorithms",
  "limit": 10,
  "threshold": 0.7,
  "tenantId": "tenant-123",
  "rankingMethod": "hybrid",
  "boostRecent": true,
  "groupByUrl": false
}
```

#### Parameters

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `query` | string | Yes | Search query text |
| `limit` | number | No | Maximum number of results (1-100) |
| `threshold` | number | No | Similarity threshold (0-1) |
| `tenantId` | string | Yes | Tenant identifier |
| `websiteIds` | string[] | No | Filter by website IDs |
| `urlIds` | string[] | No | Filter by URL IDs |
| `providers` | string[] | No | Filter by AI providers |
| `dateRange` | object | No | Filter by date range |
| `rankingMethod` | string | No | Ranking method (similarity/hybrid/relevance) |
| `boostRecent` | boolean | No | Boost recent content |
| `boostPopular` | boolean | No | Boost popular content |
| `minChunkLength` | number | No | Minimum chunk length filter |
| `maxChunkLength` | number | No | Maximum chunk length filter |
| `includeMetadata` | boolean | No | Include metadata in results |
| `includeContent` | boolean | No | Include full content in results |
| `groupByUrl` | boolean | No | Group results by URL |
| `enableReranker` | boolean | No | Enable reranker for result refinement |
| `rerankerConfig` | object | No | Reranker configuration overrides |
| `enableBM25` | boolean | No | Enable BM25 full-text search |
| `bm25Config` | object | No | BM25 configuration overrides |
| `bm25Weight` | number | No | Weight for BM25 results (0-1) |

#### Response

**Success (200 OK)**
```json
{
  "success": true,
  "results": [
    {
      "id": "doc1234567890",
      "content": "Machine learning algorithms are...",
      "metadata": {
        "title": "Introduction to ML",
        "chunkIndex": 0,
        "sourceUrl": "https://example.com/ml-guide"
      },
      "score": 0.85,
      "url": "https://example.com/ml-guide",
      "websiteId": "website123",
      "urlId": "url123",
      "provider": "openai",
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-01-15T10:30:00Z"
    }
  ],
  "total": 1,
  "query": "machine learning algorithms",
  "config": { /* search configuration */ },
  "executionTime": 150,
  "provider": "openai"
}
```

#### Example

```bash
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your-token" \
  -d '{
    "query": "machine learning",
    "limit": 5,
    "threshold": 0.6,
    "tenantId": "tenant-123",
    "rankingMethod": "hybrid"
  }'
```

---

### Get Search Suggestions

```http
GET /api/search?tenantId=tenant-123&query=machine&action=suggestions
```

#### Response

**Success (200 OK)**
```json
{
  "success": true,
  "suggestions": [
    "machine learning",
    "machine vision",
    "machine translation"
  ]
}
```

---

### Get Search Analytics

```http
GET /api/search?tenantId=tenant-123&action=analytics&timeRange=2024-01-01,2024-01-31
```

#### Response

**Success (200 OK)**
```json
{
  "success": true,
  "analytics": {
    "totalDocuments": 1250,
    "documentsByProvider": {
      "openai": 800,
      "google": 450
    },
    "documentsByWebsite": {
      "website1": 500,
      "website2": 750
    },
    "recentActivity": [
      {
        "id": "doc123",
        "websiteId": "website1",
        "urlId": "url1",
        "provider": "openai",
        "createdAt": "2024-01-15T10:30:00Z"
      }
    ]
  }
}
```

---

## Configuration API

### Get AI Provider Configuration

```http
GET /api/config/ai-provider
```

#### Response

**Success (200 OK)**
```json
{
  "success": true,
  "config": {
    "provider": "openai",
    "model": "text-embedding-3-small",
    "dimensions": 1536,
    "maxTokens": 8192,
    "supportsBatch": true
  },
  "validation": {
    "valid": true,
    "errors": []
  },
  "availableProviders": ["openai", "google"]
}
```

#### Example

```bash
curl -X GET http://localhost:3000/api/config/ai-provider \
  -H "Authorization: Bearer your-token"
```

---

### Switch AI Provider

```http
POST /api/config/ai-provider
Content-Type: application/json

{
  "provider": "google"
}
```

#### Parameters

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `provider` | string | Yes | AI provider to switch to (`openai` or `google`) |

#### Response

**Success (200 OK)**
```json
{
  "success": true,
  "message": "Successfully switched to google provider",
  "currentProvider": "google"
}
```

**Error (400 Bad Request)**
```json
{
  "success": false,
  "error": "Provider google is not available. Available providers: openai"
}
```

#### Example

```bash
curl -X POST http://localhost:3000/api/config/ai-provider \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your-token" \
  -d '{"provider": "google"}'
```

---

### Get Indexing Configuration

```http
GET /api/config/indexing?tenantId=tenant-123
```

#### Response

**Success (200 OK)**
```json
{
  "success": true,
  "config": {
    "chunkSize": 1000,
    "chunkOverlap": 200,
    "separators": ["\n\n", "\n", " ", ""],
    "minChunkLength": 50,
    "maxChunkLength": 2000,
    "removeHtml": true,
    "removeMarkdown": false,
    "extractTitle": true,
    "extractDescription": true,
    "extractKeywords": true,
    "extractHeaders": true,
    "minWordCount": 10,
    "maxWordCount": 500,
    "removeEmptyChunks": true,
    "removeDuplicateChunks": true,
    "language": "en",
    "detectLanguage": true,
    "preserveFormatting": false,
    "extractLinks": true,
    "extractImages": true,
    "extractTables": true
  }
}
```

---

### Update Indexing Configuration

```http
POST /api/config/indexing
Content-Type: application/json

{
  "tenantId": "tenant-123",
  "config": {
    "chunkSize": 1200,
    "chunkOverlap": 250,
    "minChunkLength": 100
  }
}
```

#### Parameters

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `tenantId` | string | Yes | Tenant identifier |
| `config` | object | Yes | Indexing configuration updates |

#### Response

**Success (200 OK)**
```json
{
  "success": true,
  "config": { /* updated configuration */ },
  "message": "Indexing configuration updated successfully"
}
```

---

### Get Indexing Recommendations

```http
GET /api/config/indexing?tenantId=tenant-123&action=recommendations&contentType=webpage
```

#### Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `tenantId` | string | Yes | Tenant identifier |
| `action` | string | Yes | Must be "recommendations" |
| `contentType` | string | Yes | Content type (webpage/document/article/technical) |

#### Response

**Success (200 OK)**
```json
{
  "success": true,
  "recommendedConfig": {
    "chunkSize": 800,
    "chunkOverlap": 150,
    "removeHtml": true,
    "extractLinks": true,
    "extractImages": true
  },
  "contentType": "webpage"
}
```

---

### Analyze Content for Indexing

```http
GET /api/config/indexing?tenantId=tenant-123&action=analyze&content=<content>
```

#### Response

**Success (200 OK)**
```json
{
  "success": true,
  "analysis": {
    "suggestedChunkSize": 1000,
    "suggestedOverlap": 200,
    "contentType": "article",
    "recommendations": [
      "Content is very long, consider increasing chunk size",
      "HTML detected, enable HTML removal for better text extraction"
    ]
  }
}
```

---

### Get Reranker Configuration

```http
GET /api/config/reranker?tenantId=tenant-123
```

#### Response

**Success (200 OK)**
```json
{
  "success": true,
  "config": {
    "enabled": false,
    "method": "hybrid-score",
    "topK": 50,
    "boostFactors": {
      "recency": 0.1,
      "popularity": 0.05,
      "contentLength": 0.02,
      "metadataRichness": 0.03
    },
    "customWeights": {
      "similarity": 0.6,
      "keywordMatch": 0.2,
      "titleMatch": 0.15,
      "contentMatch": 0.05
    }
  }
}
```

---

### Update Reranker Configuration

```http
POST /api/config/reranker
Content-Type: application/json

{
  "tenantId": "tenant-123",
  "config": {
    "enabled": true,
    "method": "hybrid-score",
    "topK": 100
  }
}
```

#### Parameters

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `tenantId` | string | Yes | Tenant identifier |
| `config` | object | Yes | Reranker configuration updates |

#### Response

**Success (200 OK)**
```json
{
  "success": true,
  "config": { /* updated configuration */ },
  "message": "Reranker configuration updated successfully"
}
```

---

### Get BM25 Configuration

```http
GET /api/config/bm25?tenantId=tenant-123
```

#### Response

**Success (200 OK)**
```json
{
  "success": true,
  "config": {
    "enabled": false,
    "k1": 1.2,
    "b": 0.75,
    "weight": 0.3,
    "minTermFreq": 1,
    "maxTerms": 100,
    "boostFields": {
      "title": 2.0,
      "content": 1.0,
      "metadata": 1.5
    }
  }
}
```

---

### Update BM25 Configuration

```http
POST /api/config/bm25
Content-Type: application/json

{
  "tenantId": "tenant-123",
  "config": {
    "enabled": true,
    "k1": 1.5,
    "b": 0.8,
    "weight": 0.4
  }
}
```

#### Parameters

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `tenantId` | string | Yes | Tenant identifier |
| `config` | object | Yes | BM25 configuration updates |

#### Response

**Success (200 OK)**
```json
{
  "success": true,
  "config": { /* updated configuration */ },
  "message": "BM25 configuration updated successfully"
}
```

---

## Webhooks

### Job Status Updates

The service can send webhooks when job status changes:

```http
POST <your-webhook-url>
Content-Type: application/json

{
  "event": "job.completed",
  "jobId": "process-single-url",
  "runId": "run1234567890",
  "status": "completed",
  "payload": {
    "urlId": "url1234567890",
    "url": "https://example.com/page1",
    "tenantId": "tenant-123"
  },
  "timestamp": "2024-01-15T10:35:00Z"
}
```

### Webhook Events

| Event | Description |
|-------|-------------|
| `job.started` | Job execution started |
| `job.completed` | Job completed successfully |
| `job.failed` | Job failed with error |
| `job.retrying` | Job retrying after failure |

---

## SDK Examples

### JavaScript/TypeScript

```typescript
class KnowledgeServiceClient {
  constructor(private baseUrl: string, private apiKey: string) {}

  async createWebsite(url: string, tenantId: string) {
    const response = await fetch(`${this.baseUrl}/api/websites`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({ url, tenantId }),
    });
    return response.json();
  }

  async listWebsites(tenantId: string) {
    const response = await fetch(`${this.baseUrl}/api/websites?tenantId=${tenantId}`, {
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
      },
    });
    return response.json();
  }

  async reindexWebsite(websiteId: string) {
    const response = await fetch(`${this.baseUrl}/api/websites/${websiteId}/reindex`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
      },
    });
    return response.json();
  }

  async toggleUrl(urlId: string, isEnabled: boolean) {
    const response = await fetch(`${this.baseUrl}/api/urls/${urlId}/toggle`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({ isEnabled }),
    });
    return response.json();
  }

  async reindexUrl(urlId: string) {
    const response = await fetch(`${this.baseUrl}/api/urls/${urlId}/reindex`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
      },
    });
    return response.json();
  }
}

// Usage
const client = new KnowledgeServiceClient('http://localhost:3000', 'your-api-key');

// Create a website
const website = await client.createWebsite('https://example.com', 'tenant-123');

// List websites
const websites = await client.listWebsites('tenant-123');

// Reindex a website
await client.reindexWebsite(website.websiteId);
```

### Python

```python
import requests
from typing import Dict, List, Optional

class KnowledgeServiceClient:
    def __init__(self, base_url: str, api_key: str):
        self.base_url = base_url
        self.headers = {
            'Authorization': f'Bearer {api_key}',
            'Content-Type': 'application/json'
        }

    def create_website(self, url: str, tenant_id: str) -> Dict:
        response = requests.post(
            f'{self.base_url}/api/websites',
            headers=self.headers,
            json={'url': url, 'tenantId': tenant_id}
        )
        return response.json()

    def list_websites(self, tenant_id: str) -> Dict:
        response = requests.get(
            f'{self.base_url}/api/websites',
            headers=self.headers,
            params={'tenantId': tenant_id}
        )
        return response.json()

    def reindex_website(self, website_id: str) -> Dict:
        response = requests.post(
            f'{self.base_url}/api/websites/{website_id}/reindex',
            headers=self.headers
        )
        return response.json()

    def toggle_url(self, url_id: str, is_enabled: bool) -> Dict:
        response = requests.patch(
            f'{self.base_url}/api/urls/{url_id}/toggle',
            headers=self.headers,
            json={'isEnabled': is_enabled}
        )
        return response.json()

    def reindex_url(self, url_id: str) -> Dict:
        response = requests.post(
            f'{self.base_url}/api/urls/{url_id}/reindex',
            headers=self.headers
        )
        return response.json()

# Usage
client = KnowledgeServiceClient('http://localhost:3000', 'your-api-key')

# Create a website
website = client.create_website('https://example.com', 'tenant-123')

# List websites
websites = client.list_websites('tenant-123')

# Reindex a website
client.reindex_website(website['websiteId'])
```

---

## Testing

### Test Endpoints

Use the provided test endpoints to verify API functionality:

```bash
# Test website creation
curl -X POST http://localhost:3000/api/websites \
  -H "Content-Type: application/json" \
  -d '{"url":"https://httpbin.org","tenantId":"test-tenant"}'

# Test website listing
curl -X GET "http://localhost:3000/api/websites?tenantId=test-tenant"

# Test URL toggling
curl -X PATCH http://localhost:3000/api/urls/{urlId}/toggle \
  -H "Content-Type: application/json" \
  -d '{"isEnabled":false}'
```

### Load Testing

Use tools like Apache Bench or Artillery for load testing:

```bash
# Test with Apache Bench
ab -n 100 -c 10 -H "Content-Type: application/json" \
  -p test-data.json http://localhost:3000/api/websites

# Test with Artillery
artillery run load-test.yml
```

---

## Changelog

### Version 1.0.0
- Initial release
- Website indexing and URL processing
- Multi-tenant architecture
- Background job processing
- RESTful API endpoints
- Dashboard interface

---

## Support

For API support and questions:
- Create an issue in the repository
- Check the troubleshooting section
- Review the error responses
- Contact the development team

---

**API Version:** 1.0.0  
**Last Updated:** 2024-01-15
