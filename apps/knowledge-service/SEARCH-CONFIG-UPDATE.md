# Search and Configuration Update

## 🎯 Overview

Added comprehensive search and configuration capabilities to the Knowledge Service, including advanced vector search, configurable indexing parameters, and a full-featured dashboard interface.

## ✨ New Features

### 1. Advanced Vector Search
- **Multiple Ranking Methods**: Similarity, Hybrid, and Relevance search
- **Configurable Filtering**: Website, URL, date range, provider, and content length filters
- **Smart Boosting**: Recency and popularity boosting options
- **Result Grouping**: Group results by URL to avoid duplicates
- **Search Suggestions**: Auto-complete suggestions based on existing content
- **Search Analytics**: Comprehensive search statistics and metrics

### 2. Configurable Indexing
- **Chunking Parameters**: Customizable chunk size, overlap, and separators
- **Content Processing**: HTML removal, markdown handling, metadata extraction
- **Quality Filters**: Word count limits, empty chunk removal, duplicate detection
- **Language Processing**: Language detection and filtering
- **Content Analysis**: Automatic content type detection and recommendations

### 3. Enhanced Dashboard
- **Tabbed Interface**: Separate tabs for Websites, Search, and Configuration
- **Search Interface**: Full-featured search with advanced filters
- **Configuration Panels**: Real-time configuration management
- **Analytics Dashboard**: Search and indexing statistics
- **AI Provider Management**: Switch between OpenAI and Google AI

## 🔧 Technical Implementation

### New Services

#### Search Service (`src/lib/services/search.ts`)
```typescript
interface SearchConfig {
  query: string
  limit?: number
  threshold?: number
  tenantId: string
  websiteIds?: string[]
  urlIds?: string[]
  providers?: string[]
  dateRange?: { start: Date; end: Date }
  rankingMethod?: 'similarity' | 'hybrid' | 'relevance'
  boostRecent?: boolean
  boostPopular?: boolean
  minChunkLength?: number
  maxChunkLength?: number
  includeMetadata?: boolean
  includeContent?: boolean
  groupByUrl?: boolean
}
```

#### Indexing Configuration Service (`src/lib/services/indexing-config.ts`)
```typescript
interface IndexingConfig {
  chunkSize: number
  chunkOverlap: number
  separators: string[]
  minChunkLength: number
  maxChunkLength: number
  removeHtml: boolean
  removeMarkdown: boolean
  extractTitle: boolean
  extractDescription: boolean
  extractKeywords: boolean
  extractHeaders: boolean
  minWordCount: number
  maxWordCount: number
  removeEmptyChunks: boolean
  removeDuplicateChunks: boolean
  language: string
  detectLanguage: boolean
  preserveFormatting: boolean
  extractLinks: boolean
  extractImages: boolean
  extractTables: boolean
}
```

### New API Endpoints

#### Search API
- `POST /api/search` - Perform vector similarity search
- `GET /api/search?action=suggestions` - Get search suggestions
- `GET /api/search?action=analytics` - Get search analytics

#### Configuration API
- `GET /api/config/indexing` - Get indexing configuration
- `POST /api/config/indexing` - Update indexing configuration
- `GET /api/config/indexing?action=recommendations` - Get recommendations
- `GET /api/config/indexing?action=analyze` - Analyze content

### Updated Components

#### Search Interface (`src/components/SearchInterface.tsx`)
- Advanced search form with filters
- Real-time search results
- Configuration management
- Analytics dashboard
- Tabbed interface for different features

#### Enhanced Dashboard (`src/app/page.tsx`)
- Tabbed interface (Websites, Search, Configuration)
- Integrated search functionality
- Configuration management
- AI provider switching

## 🔍 Search Features

### Ranking Methods

#### 1. Similarity Search
- Pure vector similarity matching
- Cosine similarity calculation
- Configurable similarity threshold

#### 2. Hybrid Search
- Combines similarity with content analysis
- Length-based boosting
- Metadata richness scoring
- Content quality assessment

#### 3. Relevance Search
- Keyword matching combined with similarity
- Query term frequency analysis
- Semantic understanding
- Context-aware scoring

### Filtering Options

#### Content Filters
- **Website Filtering**: Search within specific websites
- **URL Filtering**: Search within specific URLs
- **Date Range**: Filter by content creation date
- **Provider Filtering**: Filter by AI provider
- **Length Filters**: Filter by chunk size

#### Quality Filters
- **Similarity Threshold**: Minimum similarity score
- **Content Length**: Min/max chunk lengths
- **Word Count**: Min/max word counts
- **Metadata Requirements**: Required metadata fields

### Boosting Options

#### Recency Boost
- Boost recently created content
- Time-based scoring
- Configurable decay rate

#### Popularity Boost
- Boost frequently accessed content
- Usage-based scoring
- Configurable boost factors

## ⚙️ Configuration Features

### Indexing Parameters

#### Chunking Configuration
```typescript
{
  chunkSize: 1000,        // Characters per chunk
  chunkOverlap: 200,      // Overlap between chunks
  separators: ['\n\n', '\n', ' ', '']  // Text splitting separators
}
```

#### Content Processing
```typescript
{
  removeHtml: true,       // Remove HTML tags
  removeMarkdown: false,  // Remove markdown formatting
  extractTitle: true,     // Extract page titles
  extractDescription: true, // Extract descriptions
  extractKeywords: true,  // Extract keywords
  extractHeaders: true,   // Extract headers
  extractLinks: true,     // Extract links
  extractImages: true,    // Extract images
  extractTables: true     // Extract tables
}
```

#### Quality Filters
```typescript
{
  minChunkLength: 50,     // Minimum chunk length
  maxChunkLength: 2000,   // Maximum chunk length
  minWordCount: 10,       // Minimum word count
  maxWordCount: 500,      // Maximum word count
  removeEmptyChunks: true, // Remove empty chunks
  removeDuplicateChunks: true // Remove duplicates
}
```

### Content Type Recommendations

#### Webpage
- Chunk size: 800 characters
- Overlap: 150 characters
- HTML removal enabled
- Link and image extraction

#### Document
- Chunk size: 1200 characters
- Overlap: 250 characters
- Formatting preserved
- Table extraction enabled

#### Article
- Chunk size: 1000 characters
- Overlap: 200 characters
- Header extraction enabled
- Keyword extraction enabled

#### Technical
- Chunk size: 1500 characters
- Overlap: 300 characters
- Formatting preserved
- Code and table extraction

## 📊 Analytics and Monitoring

### Search Analytics
- Total documents indexed
- Documents by AI provider
- Documents by website
- Recent indexing activity
- Search performance metrics

### Indexing Metrics
- Average chunk size
- Processing time
- Error rates
- Success rates
- Chunks per document

### Performance Monitoring
- Search execution time
- Query complexity analysis
- Result quality metrics
- User interaction tracking

## 🚀 Usage Examples

### Basic Search
```bash
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -d '{
    "query": "machine learning",
    "tenantId": "tenant-123",
    "limit": 10,
    "threshold": 0.7
  }'
```

### Advanced Search with Filters
```bash
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -d '{
    "query": "artificial intelligence",
    "tenantId": "tenant-123",
    "rankingMethod": "hybrid",
    "boostRecent": true,
    "groupByUrl": true,
    "websiteIds": ["website1", "website2"],
    "dateRange": {
      "start": "2024-01-01T00:00:00Z",
      "end": "2024-01-31T23:59:59Z"
    }
  }'
```

### Configuration Management
```bash
# Get current configuration
curl "http://localhost:3000/api/config/indexing?tenantId=tenant-123"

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

# Get recommendations
curl "http://localhost:3000/api/config/indexing?tenantId=tenant-123&action=recommendations&contentType=webpage"
```

## 🎨 Dashboard Features

### Search Tab
- **Search Interface**: Query input with advanced filters
- **Results Display**: Formatted search results with metadata
- **Filter Controls**: Real-time filter adjustment
- **Search History**: Previous search queries
- **Export Options**: Export results to various formats

### Configuration Tab
- **AI Provider Management**: Switch between providers
- **Indexing Settings**: Adjust chunking parameters
- **Content Processing**: Configure text processing options
- **Quality Filters**: Set content quality requirements
- **Real-time Preview**: See configuration changes immediately

### Analytics Tab
- **Search Statistics**: Search performance metrics
- **Indexing Metrics**: Content processing statistics
- **Usage Analytics**: User interaction data
- **Performance Charts**: Visual performance indicators
- **Export Reports**: Generate analytics reports

## 🔧 Configuration Management

### Environment Variables
```env
# Search Configuration
SEARCH_DEFAULT_LIMIT=10
SEARCH_DEFAULT_THRESHOLD=0.5
SEARCH_MAX_LIMIT=100

# Indexing Configuration
INDEXING_CHUNK_SIZE=1000
INDEXING_CHUNK_OVERLAP=200
INDEXING_MIN_CHUNK_LENGTH=50
INDEXING_MAX_CHUNK_LENGTH=2000
INDEXING_LANGUAGE=en
```

### Database Schema Updates
```sql
-- Add search analytics table
CREATE TABLE "SearchAnalytics" (
  "id" TEXT PRIMARY KEY,
  "query" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "resultsCount" INTEGER NOT NULL,
  "executionTime" INTEGER NOT NULL,
  "timestamp" TIMESTAMP DEFAULT NOW()
);

-- Add indexing configuration table
CREATE TABLE "IndexingConfig" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "config" JSONB NOT NULL,
  "createdAt" TIMESTAMP DEFAULT NOW(),
  "updatedAt" TIMESTAMP DEFAULT NOW()
);
```

## 📈 Performance Optimizations

### Search Performance
- **Vector Indexing**: Optimized vector storage and retrieval
- **Query Caching**: Cache frequent search queries
- **Batch Processing**: Efficient batch operations
- **Connection Pooling**: Optimized database connections

### Indexing Performance
- **Parallel Processing**: Concurrent chunk processing
- **Memory Management**: Efficient memory usage
- **Progress Tracking**: Real-time processing updates
- **Error Recovery**: Robust error handling and retry

### Dashboard Performance
- **Lazy Loading**: Load components on demand
- **Virtual Scrolling**: Handle large result sets
- **Debounced Search**: Optimize search input
- **Caching**: Cache configuration and results

## 🛡️ Security Considerations

### Search Security
- **Tenant Isolation**: Complete data separation
- **Query Validation**: Input sanitization and validation
- **Rate Limiting**: Prevent abuse and overload
- **Access Control**: Role-based access to features

### Configuration Security
- **Validation**: Strict configuration validation
- **Audit Logging**: Track configuration changes
- **Backup/Restore**: Configuration backup capabilities
- **Version Control**: Configuration versioning

## 🔮 Future Enhancements

### Planned Features
- **Semantic Search**: Advanced semantic understanding
- **Multi-language Support**: Multiple language processing
- **Custom Models**: Support for custom embedding models
- **Real-time Search**: Live search updates
- **Search Analytics**: Advanced analytics and insights

### Potential Integrations
- **Elasticsearch**: Advanced search capabilities
- **Redis**: Caching and session management
- **Monitoring**: Advanced monitoring and alerting
- **ML Pipeline**: Machine learning integration

## 📚 Documentation Updates

### Updated Files
- `README.md` - Added search and configuration features
- `API.md` - Added search and configuration API endpoints
- `DEPLOYMENT.md` - Updated deployment instructions
- `DEVELOPMENT.md` - Added development guidelines

### New Files
- `SEARCH-CONFIG-UPDATE.md` - This update summary
- `src/lib/services/search.ts` - Search service implementation
- `src/lib/services/indexing-config.ts` - Indexing configuration service
- `src/components/SearchInterface.tsx` - Search interface component

## 🎉 Benefits

### For Developers
- **Flexible Search**: Multiple search methods and configurations
- **Easy Integration**: Simple API for search and configuration
- **Comprehensive Dashboard**: Full-featured management interface
- **Extensible Architecture**: Easy to add new features

### For Users
- **Powerful Search**: Advanced search capabilities
- **Customizable**: Full control over indexing and search
- **User-Friendly**: Intuitive dashboard interface
- **Analytics**: Comprehensive insights and metrics

### For Organizations
- **Scalable**: Handles large-scale content and searches
- **Configurable**: Adapts to different use cases
- **Monitored**: Full visibility into performance
- **Secure**: Multi-tenant and secure by design

---

## 🚀 Quick Start

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Configure Environment**
   ```bash
   npm run setup
   # Edit .env.local with your configuration
   ```

3. **Start Services**
   ```bash
   npm run dev
   npx trigger.dev@beta dev
   ```

4. **Access Dashboard**
   - Open http://localhost:3000
   - Navigate to Search tab for search functionality
   - Navigate to Configuration tab for settings

5. **Test Search**
   ```bash
   # Add a website first
   curl -X POST http://localhost:3000/api/websites \
     -H "Content-Type: application/json" \
     -d '{"url": "https://example.com", "tenantId": "demo-tenant"}'
   
   # Wait for indexing to complete, then search
   curl -X POST http://localhost:3000/api/search \
     -H "Content-Type: application/json" \
     -d '{"query": "example content", "tenantId": "demo-tenant"}'
   ```

---

**Last Updated:** 2024-01-15  
**Version:** 1.2.0  
**Status:** Production Ready
