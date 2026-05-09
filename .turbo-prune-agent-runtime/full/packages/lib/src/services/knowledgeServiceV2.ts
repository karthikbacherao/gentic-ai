export interface KnowledgeSourceResult {
  id: string;
  content: string;
  metadata: any;
  score: number;
  url: string;
  websiteId: string;
  urlId: string;
  provider: string;
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeSourceSearchResponse {
  success: boolean;
  results: KnowledgeSourceResult[];
  total: number;
  query: string;
  executionTime: number;
  provider: string;
}

export interface KnowledgeSourceChunk {
  id: string;
  content: string;
  metadata: any;
  urlId: string;
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeSourceChunksResponse {
  success: boolean;
  chunks: KnowledgeSourceChunk[];
  total: number;
  urlId: string;
}

export interface KnowledgeBaseV2 {
  totalDocuments: number;
  documentsByProvider: Record<string, number>;
  documentsByWebsite: Record<string, number>;
  recentActivity: Array<{
    id: string;
    websiteId: string;
    urlId: string;
    provider: string;
    createdAt: string;
  }>;
}

export interface KnowledgeSearchResultV2 {
  query: string;
  results: Array<{
    urlId: string;
    url: string;
    websiteId: string;
    title: string;
    content: string;
    score: number;
    provider: string;
    createdAt: string;
    tokenCount: number;
  }>;
  context: string;
  totalTokenCount: number;
  modelType: string;
  tokenLimit: number;
  tokenLimitExceeded: boolean;
}

class KnowledgeServiceV2 {
  private knowledgeSourceBaseUrl: string;
  private tenantId: string;

  constructor() {
    this.knowledgeSourceBaseUrl = process.env.NEXT_PUBLIC_KNOWLEDGE_SOURCE_BASE_URL || 'http://localhost:3001';
    this.tenantId = process.env.KNOWLEDGE_SOURCE_TENANT_ID || 'demo-tenant';
  }

  // Update tenantId directly (e.g., when switching tenants)
  setTenantId(tenantId: string): void {
    if (tenantId && typeof tenantId === 'string') {
      this.tenantId = tenantId;
    }
  }

  // Follow Askable convention: tenantId = `askable-${user.id}`
  setTenantFromUserId(userId: string): void {
    if (userId && typeof userId === 'string') {
      this.tenantId = `askable-${userId}`;
    }
  }

  getTenantId(): string {
    return this.tenantId;
  }

  async loadKnowledgeBase(): Promise<KnowledgeBaseV2> {
    try {
      const response = await fetch(`${this.knowledgeSourceBaseUrl}/api/search?action=analytics&tenantId=${this.tenantId}`);
      
      if (!response.ok) {
        throw new Error('Failed to load knowledge base analytics');
      }
      
      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Failed to load knowledge base');
      }
      
      return data.analytics;
    } catch (error) {
      console.error('Error loading v2 knowledge base:', error);
      return {
        totalDocuments: 0,
        documentsByProvider: {},
        documentsByWebsite: {},
        recentActivity: []
      };
    }
  }


  async searchKnowledge(query: string, modelType: string = 'gemini-live'): Promise<KnowledgeSearchResultV2> {
    try {
      console.debug('[knowledgeServiceV2] Starting knowledge search:', {
        query,
        modelType,
        tenantId: this.tenantId,
        baseUrl: this.knowledgeSourceBaseUrl
      });

      // Search for relevant documents
      const searchResponse = await fetch(`${this.knowledgeSourceBaseUrl}/api/search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query,
          tenantId: this.tenantId,
          limit: 10,
          threshold: 0.5,
          includeContent: true,
          includeMetadata: true,
          groupByUrl: true
        }),
      });

      if (!searchResponse.ok) {
        throw new Error('Failed to search knowledge source');
      }

      const searchData: KnowledgeSourceSearchResponse = await searchResponse.json();
      
      if (!searchData.success) {
        throw new Error('Search failed');
      }

      console.debug('[knowledgeServiceV2] Initial search results:', {
        totalResults: searchData.results.length,
        firstResult: searchData.results[0]?.url
      });

      // Deduplicate results by urlId first
      const uniqueResults = this.deduplicateByUrlId(searchData.results);
      
      console.debug('[knowledgeServiceV2] After deduplication:', {
        originalCount: searchData.results.length,
        uniqueCount: uniqueResults.length
      });

      // Get full page content for each unique result
      const results = await Promise.all(
        uniqueResults.map(async (result) => {
          const chunks = await this.getChunksForUrl(result.urlId);
          const fullContent = this.combineChunksInOrder(chunks);
          const tokenCount = this.estimateTokenCount(fullContent);
          
          console.debug('[knowledgeServiceV2] Processed result:', {
            urlId: result.urlId,
            chunkCount: chunks.length,
            tokenCount,
            title: this.extractTitleFromContent(fullContent) || result.url
          });

          return {
            urlId: result.urlId,
            url: result.url,
            websiteId: result.websiteId,
            title: this.extractTitleFromContent(fullContent) || result.url,
            content: fullContent,
            score: result.score,
            provider: result.provider,
            createdAt: result.createdAt,
            tokenCount
          };
        })
      );

      // Calculate total token count and check limits
      const totalTokenCount = results.reduce((sum, result) => sum + result.tokenCount, 0);
      const tokenLimit = this.getTokenLimit(modelType);
      const tokenLimitExceeded = totalTokenCount > tokenLimit;

      // Log token limit status
      if (tokenLimitExceeded) {
        console.warn(`[knowledgeServiceV2] Knowledge base token limit exceeded for ${modelType}:`, {
          totalTokenCount,
          tokenLimit,
          excessTokens: totalTokenCount - tokenLimit,
          resultsCount: results.length
        });
      } else {
        console.log(`[knowledgeServiceV2] Knowledge base token usage for ${modelType}:`, {
          totalTokenCount,
          tokenLimit,
          utilizationPercent: Math.round((totalTokenCount / tokenLimit) * 100)
        });
      }

      // Create context from results
      const context = this.formatResultsForContext(results, tokenLimitExceeded);

      console.debug('[knowledgeServiceV2] Search completed:', {
        finalResultCount: results.length,
        contextLength: context.length,
        tokenLimitExceeded
      });

      return {
        query,
        results,
        context,
        totalTokenCount,
        modelType,
        tokenLimit,
        tokenLimitExceeded
      };
    } catch (error) {
      console.error('[knowledgeServiceV2] Error searching v2 knowledge base:', error);
      return {
        query,
        results: [],
        context: '',
        totalTokenCount: 0,
        modelType,
        tokenLimit: this.getTokenLimit(modelType),
        tokenLimitExceeded: false
      };
    }
  }

  private async getChunksForUrl(urlId: string): Promise<KnowledgeSourceChunk[]> {
    try {
      console.log(`getting chunks for urlId ${urlId}`)
      const response = await fetch(`${this.knowledgeSourceBaseUrl}/api/urls/${urlId}/chunks?tenantId=${encodeURIComponent(this.tenantId)}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch chunks for URL');
      }
      
      const data: KnowledgeSourceChunksResponse = await response.json();
      console.log(data)
      
      if (!data.success) {
        throw new Error('Failed to fetch chunks');
      }
      
      return data.chunks;
    } catch (error) {
      console.error('Error fetching chunks for URL:', urlId, error);
      return [];
    }
  }

  private combineChunksInOrder(chunks: KnowledgeSourceChunk[]): string {
    // Sort chunks by creation time to maintain order
    const sortedChunks = chunks.sort((a, b) => 
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
    
    // Combine chunks with proper spacing
    return sortedChunks.map(chunk => chunk.content).join('\n\n');
  }

  private extractTitleFromContent(content: string): string | null {
    // Try to extract title from markdown headers
    const h1Match = content.match(/^#\s+(.+)$/m);
    if (h1Match) {
      return h1Match[1].trim();
    }
    
    const h2Match = content.match(/^##\s+(.+)$/m);
    if (h2Match) {
      return h2Match[1].trim();
    }
    
    // Try to extract from first line if it looks like a title
    const firstLine = content.split('\n')[0]?.trim();
    if (firstLine && firstLine.length > 10 && firstLine.length < 100) {
      return firstLine;
    }
    
    return null;
  }

  private estimateTokenCount(text: string): number {
    // Rough estimation: 1 token ≈ 4 characters for English text
    // This is a conservative estimate
    return Math.ceil(text.length / 4);
  }

  private getTokenLimit(modelType: string): number {
    switch (modelType) {
      case 'gemini-live':
        return 32000; // 32k tokens for Gemini Live
      case 'native-audio':
        return 128000; // 128k tokens for native audio
      default:
        return 32000; // Default to Gemini Live limit
    }
  }

  private deduplicateByUrlId(results: KnowledgeSourceResult[]): KnowledgeSourceResult[] {
    const urlIdMap = new Map<string, KnowledgeSourceResult>();
    
    // Keep the highest scoring result for each urlId
    for (const result of results) {
      const existing = urlIdMap.get(result.urlId);
      if (!existing || result.score > existing.score) {
        urlIdMap.set(result.urlId, result);
      }
    }
    
    // Convert back to array and sort by score
    return Array.from(urlIdMap.values()).sort((a, b) => b.score - a.score);
  }

  private formatResultsForContext(results: KnowledgeSearchResultV2['results'], tokenLimitExceeded: boolean): string {
    if (results.length === 0) {
      return '';
    }

    let context = `\n\nBased on the knowledge base, here are relevant insights:\n\n`;
    
    if (tokenLimitExceeded) {
      context += `⚠️ Note: The knowledge base content exceeds the token limit for this model. Results may be truncated.\n\n`;
    }

    results.forEach((result, index) => {
      context += `---\n`;
      context += `Source ${index + 1}: ${result.title}\n`;
      context += `URL: ${result.url}\n`;
      context += `Relevance Score: ${result.score.toFixed(3)}\n`;
      context += `Content:\n${result.content}\n\n`;
    });

    context += `\nPlease use this information to provide factual, detailed answers. Reference specific sources when relevant.`;
    
    return context;
  }

  formatResultForContext(result: KnowledgeSearchResultV2['results'][0]): string {
    return `
Source: ${result.title}
URL: ${result.url}
Relevance Score: ${result.score.toFixed(3)}
Content: ${result.content}
`;
  }

  generateFollowUpQuestions(query: string, results: KnowledgeSearchResultV2['results']): string[] {
    const followUps: string[] = [];
    
    if (results.length > 0) {
      results.slice(0, 2).forEach(result => {
        if (result.title.toLowerCase().includes('marketing')) {
          followUps.push('What are the latest marketing trends?');
          followUps.push('How can I improve my digital marketing strategy?');
        }
        if (result.title.toLowerCase().includes('career') || result.title.toLowerCase().includes('professional')) {
          followUps.push('What skills should I develop for career growth?');
          followUps.push('How can I transition to a new career?');
        }
        if (result.title.toLowerCase().includes('leadership')) {
          followUps.push('What makes a great leader?');
          followUps.push('How can I develop leadership skills?');
        }
      });
    }
    
    // Add some general follow-ups based on the knowledge base
    followUps.push('Tell me more about personal development strategies');
    followUps.push('What are the key insights from successful entrepreneurs?');
    
    return Array.from(new Set(followUps)).slice(0, 3); // Remove duplicates and limit to 3
  }
}

export const knowledgeServiceV2 = new KnowledgeServiceV2();
