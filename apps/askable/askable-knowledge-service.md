# Askable Knowledge Service Documentation

| Version | Status | Last Updated |
|---------|--------|--------------|
| 0.1.0 | ✅ Production | January 2025 |

---

## Executive Summary

The Askable Knowledge Service is currently at version 0.1.0 and is fully operational in production. The service provides comprehensive AI-powered knowledge indexing and search capabilities, automatically discovering and indexing website content into a vector database for semantic search. It features multi-tenant architecture with complete tenant isolation, automated website discovery using Firecrawl, reliable background job processing with Trigger.dev, advanced vector search with configurable ranking, optional reranking and BM25 full-text search, and support for multiple AI providers (OpenAI and Google Generative AI). The service includes a real-time Material-UI dashboard for management and a complete RESTful API. While core functionality is complete and scalable, there are opportunities to implement cross-lingual search capabilities, advanced reranking with cross-encoder models, document connector support, and query expansion techniques to further enhance search relevance and coverage.

---

## Detailed Overview

| Component | Status | Version | Key Features |
|-----------|--------|---------|--------------|
| **Website Discovery** | ✅ Production | 0.1.0 | Firecrawl integration, automated URL discovery, link analysis, intelligent filtering |
| **Content Scraping** | ✅ Production | 0.1.0 | Gentic.in API integration, markdown conversion, content extraction, metadata extraction |
| **Vector Search** | ✅ Production | 0.1.0 | OpenAI/Google AI embeddings, Supabase vector store, similarity search, configurable ranking |
| **BM25 Full-Text Search** | ✅ Production | 0.1.0 | Hybrid search, configurable parameters (k1, b, weight), field boosting, term processing |
| **Reranker System** | ✅ Production | 0.1.0 | Multiple methods (hybrid-score, BM25 boost), configurable top-K, boost factors |
| **Background Jobs** | ✅ Production | 0.1.0 | Trigger.dev integration, website indexing, URL processing, weekly rescans, retry mechanisms |
| **Multi-tenant Architecture** | ✅ Production | 0.1.0 | Complete tenant isolation, tenantId scoping, secure data separation |
| **Indexing Configuration** | ✅ Production | 0.1.0 | Customizable chunking, filtering, content processing, quality filters, language detection |
| **Dashboard UI** | ✅ Production | 0.1.0 | Material-UI interface, website management, search interface, configuration panels |
| **RESTful API** | ✅ Production | 0.1.0 | Complete API for websites, URLs, search, configuration, reindexing |
| **AI Provider Support** | ✅ Production | 0.1.0 | OpenAI and Google AI embeddings, auto-detection, manual selection, provider switching |
| **Cross-lingual Search** | ❌ Not Started | - | No cross-language search capabilities |
| **Advanced Reranking** | ⚠️ Partial | 0.1.0 | Basic reranking implemented, cross-encoder models not yet integrated |
| **Document Connectors** | ❌ Not Started | - | No support for PDF, Word, or other document types |
| **Query Expansion** | ❌ Not Started | - | No query expansion or synonym matching |

---

## Features Roadmap

### Version 0.2.0 (Next Release)

| Feature ID | Feature | Priority | Status | Description | Implementation Details |
|-----------|---------|----------|--------|-------------|----------------------|
| **AS-KS-2-1** | **Cross-lingual Search** | High | ❌ Not Started | Enable search across multiple languages with automatic language detection and translation | Multi-language embeddings, language detection, query translation, cross-language matching |
| **AS-KS-2-2** | **Advanced Reranking with Cross-encoder** | High | ❌ Not Started | Implement neural cross-encoder models for improved search result relevance | Cross-encoder model integration, model selection, inference optimization, result reranking |
| **AS-KS-2-3** | **Document Connector Support** | Medium | ❌ Not Started | Add support for indexing PDF, Word, Excel, and other document formats | Document parsing libraries, format converters, metadata extraction, chunking strategies |
| **AS-KS-2-4** | **Query Expansion** | Medium | ❌ Not Started | Implement query expansion with synonyms, related terms, and semantic variations | Synonym dictionaries, semantic expansion, query rewriting, expansion strategies |
| **AS-KS-2-5** | **Search Analytics Dashboard** | Medium | ❌ Not Started | Comprehensive analytics for search queries, results, and user behavior | Query analytics, result click-through rates, search trends, performance metrics |

### Version 0.3.0 (Future Release)

| Feature ID | Feature | Priority | Status | Description | Implementation Details |
|-----------|---------|----------|--------|-------------|----------------------|
| **AS-KS-3-1** | **Real-time Indexing** | High | ❌ Not Started | Support for real-time content updates and incremental indexing | Webhook integration, change detection, incremental updates, real-time sync |
| **AS-KS-3-2** | **Advanced Filtering** | Medium | ❌ Not Started | Enhanced filtering with faceted search, date ranges, and complex queries | Faceted search, advanced query builder, filter combinations, filter analytics |
| **AS-KS-3-3** | **Knowledge Graph Integration** | Medium | ❌ Not Started | Build and leverage knowledge graphs for enhanced search and relationships | Graph database integration, entity extraction, relationship mapping, graph queries |
| **AS-KS-3-4** | **Content Quality Scoring** | Medium | ❌ Not Started | Automatic content quality assessment and ranking | Quality metrics, content scoring algorithms, quality-based filtering |
| **AS-KS-3-5** | **API Rate Limiting** | Low | ❌ Not Started | Implement rate limiting for API endpoints to prevent abuse | Rate limiting middleware, per-tenant limits, API key management, quota tracking |

---

## Detailed Feature Specifications

### Version 0.2.0 Features

#### AS-KS-2-1: Cross-lingual Search

**Objective**: Enable users to search across content in multiple languages, automatically detecting query language and finding relevant results regardless of content language.

**Current State**: 
- Search works within single language
- No cross-language matching
- Language detection not implemented for queries
- No query translation

**Implementation Requirements**:
- **Multi-language Embeddings**:
  - Support for multilingual embedding models
  - Language-agnostic embeddings (e.g., multilingual-MiniLM, multilingual-e5)
  - Embedding model selection per tenant
  - Embedding dimension compatibility (1536 for OpenAI, 768 for Google, variable for multilingual)
  
- **Language Detection**:
  - Detect query language automatically
  - Detect content language during indexing
  - Language metadata storage
  - Language confidence scores
  
- **Query Translation**:
  - Translate queries to target languages
  - Support multiple translation providers
  - Translation caching
  - Fallback to original query
  
- **Cross-language Matching**:
  - Search across all languages
  - Language-specific boosting
  - Result language indication
  - Language filter options

**Success Criteria**:
- Cross-lingual search functional
- Query language detected accurately (>95%)
- Relevant results found across languages
- Performance maintained (<2s search time)
- Language metadata accurate

**Files to Create/Modify**:
- `apps/knowledge-service/src/lib/services/multilingual-search.ts` - Multilingual search service
- `apps/knowledge-service/src/lib/services/language-detection.ts` - Language detection utility
- `apps/knowledge-service/src/lib/services/query-translation.ts` - Query translation service
- `apps/knowledge-service/src/lib/services/embeddings.ts` - Add multilingual model support
- `apps/knowledge-service/src/app/api/search/route.ts` - Integrate cross-lingual search
- Database schema updates for language metadata

---

#### AS-KS-2-2: Advanced Reranking with Cross-encoder

**Objective**: Implement neural cross-encoder models for significantly improved search result relevance through deep semantic understanding.

**Current State**: 
- Basic reranking with hybrid-score and BM25 boost
- No neural reranking models
- Reranking is lightweight but less accurate

**Implementation Requirements**:
- **Cross-encoder Model Integration**:
  - Choose cross-encoder model (e.g., ms-marco-MiniLM, cross-encoder/ms-marco-MiniLM)
  - Model loading and initialization
  - Batch inference support
  - Model versioning
  
- **Reranking Pipeline**:
  - Integrate cross-encoder into search pipeline
  - Top-K selection before reranking (e.g., rerank top 100)
  - Reranking inference
  - Result reordering
  
- **Performance Optimization**:
  - Model quantization
  - Batch processing
  - Caching strategies
  - GPU acceleration (optional)
  
- **Configuration**:
  - Enable/disable cross-encoder reranking
  - Model selection
  - Top-K configuration
  - Performance vs. accuracy trade-offs

**Success Criteria**:
- Cross-encoder reranking functional
- Improved search relevance (measured by click-through rate)
- Acceptable performance (<500ms reranking time)
- Configurable and optional
- Model updates possible

**Files to Create/Modify**:
- `apps/knowledge-service/src/lib/services/cross-encoder-reranker.ts` - Cross-encoder service
- `apps/knowledge-service/src/lib/services/reranker.ts` - Integrate cross-encoder
- `apps/knowledge-service/src/app/api/config/reranker/route.ts` - Add cross-encoder config
- Model storage and loading utilities
- Performance monitoring for reranking

---

#### AS-KS-2-3: Document Connector Support

**Objective**: Enable indexing of various document formats (PDF, Word, Excel, PowerPoint, etc.) in addition to web pages.

**Current State**: 
- Only website/URL content indexing
- No document format support
- No file upload capability

**Implementation Requirements**:
- **Document Parsing**:
  - PDF parsing (pdf-parse, pdfjs-dist)
  - Word document parsing (mammoth, docx)
  - Excel parsing (xlsx)
  - PowerPoint parsing (pptx)
  - Markdown parsing (already supported)
  - Plain text extraction
  
- **File Upload API**:
  - File upload endpoint
  - File validation (type, size)
  - File storage (local or cloud storage)
  - File metadata extraction
  
- **Document Processing**:
  - Content extraction per format
  - Metadata extraction (title, author, date, etc.)
  - Table extraction
  - Image extraction and processing
  - Chunking strategies for documents
  
- **Indexing Integration**:
  - Document indexing workflow
  - Document-specific chunking
  - Metadata storage
  - Document versioning
  - Update detection

**Success Criteria**:
- Support for PDF, Word, Excel, PowerPoint
- File upload functional
- Content extraction accurate
- Metadata preserved
- Chunking appropriate for documents
- Performance acceptable

**Files to Create/Modify**:
- `apps/knowledge-service/src/lib/services/document-parser.ts` - Document parsing service
- `apps/knowledge-service/src/lib/services/file-upload.ts` - File upload handling
- `apps/knowledge-service/src/app/api/documents/upload/route.ts` - Upload endpoint
- `apps/knowledge-service/src/jobs/workflows/indexDocument.ts` - Document indexing job
- Document storage configuration
- Database schema updates for documents

---

#### AS-KS-2-4: Query Expansion

**Objective**: Improve search recall by expanding queries with synonyms, related terms, and semantic variations.

**Current State**: 
- Exact query matching only
- No query expansion
- No synonym support
- Limited search recall

**Implementation Requirements**:
- **Synonym Dictionaries**:
  - Build synonym databases
  - Domain-specific synonyms
  - Multi-language synonyms
  - Synonym confidence scores
  
- **Semantic Expansion**:
  - Use embedding similarity for expansion
  - Find semantically similar terms
  - Context-aware expansion
  - Expansion term ranking
  
- **Query Rewriting**:
  - Generate query variations
  - Combine original and expanded terms
  - Weight expansion terms
  - Query rewriting strategies
  
- **Expansion Strategies**:
  - Synonym expansion
  - Stemming and lemmatization
  - Acronym expansion
  - Abbreviation expansion
  - Related term expansion

**Success Criteria**:
- Query expansion functional
- Improved search recall (measured by results found)
- No significant performance degradation
- Configurable expansion strategies
- Expansion quality validated

**Files to Create/Modify**:
- `apps/knowledge-service/src/lib/services/query-expansion.ts` - Query expansion service
- `apps/knowledge-service/src/lib/services/synonyms.ts` - Synonym management
- `apps/knowledge-service/src/lib/services/search.ts` - Integrate query expansion
- Synonym database/storage
- Configuration for expansion strategies

---

#### 5. Search Analytics Dashboard

**Objective**: Provide comprehensive analytics for search queries, results, and user behavior to enable data-driven optimization.

**Current State**: 
- No search analytics
- No query tracking
- No result analytics
- No user behavior tracking

**Implementation Requirements**:
- **Query Analytics**:
  - Track all search queries
  - Query frequency analysis
  - Popular queries
  - Zero-result queries
  - Query trends over time
  
- **Result Analytics**:
  - Click-through rates
  - Result ranking effectiveness
  - Top results per query
  - Result relevance feedback
  
- **Performance Metrics**:
  - Search latency
  - Index size
  - Search volume
  - Error rates
  
- **User Behavior**:
  - Search patterns
  - Query refinement
  - Result interaction
  - Search abandonment
  
- **Analytics Dashboard**:
  - Visualizations (charts, graphs)
  - Filterable analytics
  - Export capabilities
  - Real-time updates

**Success Criteria**:
- All key metrics tracked
- Analytics dashboard functional
- Useful insights generated
- Performance impact minimal
- Data exportable
- Privacy-compliant tracking

**Files to Create/Modify**:
- `apps/knowledge-service/src/lib/services/search-analytics.ts` - Analytics service
- `apps/knowledge-service/src/app/api/analytics/search/route.ts` - Analytics API
- `apps/knowledge-service/src/app/analytics/page.tsx` - Analytics dashboard
- Database schema for analytics storage
- Analytics aggregation jobs

---

### Version 0.3.0 Features

#### AS-KS-3-1: Real-time Indexing

**Objective**: Support real-time content updates and incremental indexing without full reindexing.

**Implementation Requirements**:
- **Webhook Integration**:
  - Webhook endpoints for content updates
  - Webhook validation and security
  - Event processing
  - Webhook retry logic
  
- **Change Detection**:
  - Content change detection
  - Diff algorithms
  - Change notification
  - Incremental updates
  
- **Incremental Indexing**:
  - Update only changed content
  - Delete removed content
  - Add new content
  - Maintain index consistency
  
- **Real-time Sync**:
  - Near-instant index updates
  - Consistency guarantees
  - Conflict resolution
  - Sync status tracking

**Success Criteria**:
- Real-time indexing functional
- Index updates within seconds
- No data loss
- Consistency maintained
- Performance acceptable

---

#### 2. Advanced Filtering

**Objective**: Provide enhanced filtering capabilities with faceted search, complex queries, and advanced filter combinations.

**Implementation Requirements**:
- **Faceted Search**:
  - Facet extraction
  - Facet counts
  - Multi-select facets
  - Facet navigation
  
- **Advanced Query Builder**:
  - Boolean operators (AND, OR, NOT)
  - Nested queries
  - Field-specific queries
  - Query validation
  
- **Filter Combinations**:
  - Multiple filter types
  - Filter logic (AND/OR)
  - Filter persistence
  - Filter sharing
  
- **Filter Analytics**:
  - Popular filters
  - Filter effectiveness
  - Filter trends
  - Filter recommendations

**Success Criteria**:
- Faceted search functional
- Advanced queries work correctly
- Filter combinations supported
- Performance maintained
- User-friendly interface

---

#### AS-KS-3-3: Knowledge Graph Integration

**Objective**: Build and leverage knowledge graphs to enhance search with entity relationships and semantic connections.

**Implementation Requirements**:
- **Entity Extraction**:
  - Named entity recognition
  - Entity linking
  - Entity disambiguation
  - Entity types
  
- **Relationship Mapping**:
  - Extract relationships
  - Relationship types
  - Relationship strength
  - Relationship visualization
  
- **Graph Database**:
  - Choose graph database (Neo4j, Amazon Neptune, or custom)
  - Graph schema design
  - Graph queries
  - Graph updates
  
- **Graph-enhanced Search**:
  - Entity-based search
  - Relationship traversal
  - Graph-based ranking
  - Entity recommendations

**Success Criteria**:
- Knowledge graph functional
- Entities extracted accurately
- Relationships mapped correctly
- Graph queries performant
- Enhanced search relevance

---

#### AS-KS-3-4: Content Quality Scoring

**Objective**: Automatically assess and rank content quality to improve search result relevance.

**Implementation Requirements**:
- **Quality Metrics**:
  - Content completeness
  - Content freshness
  - Content authority
  - Content readability
  - Content uniqueness
  
- **Scoring Algorithms**:
  - Quality score calculation
  - Weighted metrics
  - Machine learning models (optional)
  - Score normalization
  
- **Quality-based Filtering**:
  - Filter by quality score
  - Quality-based ranking
  - Quality thresholds
  - Quality recommendations

**Success Criteria**:
- Quality scoring accurate
- Quality-based ranking improves results
- Configurable quality metrics
- Performance acceptable
- Quality scores visible

---

#### AS-KS-3-5: API Rate Limiting

**Objective**: Implement rate limiting for API endpoints to prevent abuse and ensure fair resource usage.

**Implementation Requirements**:
- **Rate Limiting Middleware**:
  - Rate limit check on API requests
  - Per-tenant rate limiting
  - Per-API-key rate limiting
  - Per-endpoint rate limiting
  
- **Redis-based Rate Limiting**:
  - Use Redis for rate limit counters
  - Sliding window algorithm
  - Token bucket algorithm
  - Distributed rate limiting
  
- **Rate Limit Configuration**:
  - Configurable limits per tenant
  - Configurable limits per endpoint
  - Tiered rate limits
  - Rate limit headers in responses
  
- **API Key Management**:
  - API key generation
  - API key validation
  - API key rotation
  - API key analytics

**Success Criteria**:
- Rate limiting functional
- Prevents abuse effectively
- Configurable limits
- No false positives
- Performance impact minimal

---

## Implementation Notes

- All features should maintain multi-tenant isolation
- Performance optimizations should not compromise search quality
- Cross-lingual features should support major languages (English, Hindi, Spanish, etc.)
- Document connectors should handle large files efficiently
- Analytics should be privacy-compliant (GDPR, CCPA)
- Real-time indexing should maintain data consistency
- Knowledge graph should scale to large entity counts
- Quality scoring should be transparent and explainable

---

**Last Updated:** January 2025  
**Maintained By:** Askable Development Team
