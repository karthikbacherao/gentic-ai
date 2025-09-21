export interface Episode {
  title: string;
  episodeNumber: string;
  description: string;
  keyInsights: string[];
  timestamps: Array<{
    time: string;
    quote: string;
  }>;
  tags: string[];
  content: string;
}

export interface KnowledgeBase {
  podcastInfo: {
    name: string;
    host: string;
    description: string;
  };
  episodes: Episode[];
}

export interface KnowledgeSearchResult {
  query: string;
  episodes: Episode[];
  context: string;
}

class KnowledgeService {
  private knowledgeBase: KnowledgeBase | null = null;
  private loadingPromise: Promise<KnowledgeBase> | null = null;

  async loadKnowledgeBase(): Promise<KnowledgeBase> {
    if (this.knowledgeBase) {
      return this.knowledgeBase;
    }

    if (this.loadingPromise) {
      return this.loadingPromise;
    }

    this.loadingPromise = this.fetchKnowledgeBase();
    this.knowledgeBase = await this.loadingPromise;
    return this.knowledgeBase;
  }

  private async fetchKnowledgeBase(): Promise<KnowledgeBase> {
    try {
      const response = await fetch('/api/knowledge');
      if (!response.ok) {
        throw new Error('Failed to load knowledge base');
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching knowledge base:', error);
      return {
        podcastInfo: {
          name: 'ContraMinds Podcast',
          host: 'Sivaraman Swaminathan (Swami)',
          description: 'Unlocking Personal Growth and Professional Excellence'
        },
        episodes: []
      };
    }
  }

  async searchKnowledge(query: string): Promise<KnowledgeSearchResult> {
    try {
      const response = await fetch('/api/knowledge', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query }),
      });

      if (!response.ok) {
        throw new Error('Failed to search knowledge base');
      }

      return await response.json();
    } catch (error) {
      console.error('Error searching knowledge base:', error);
      return {
        query,
        episodes: [],
        context: ''
      };
    }
  }

  formatEpisodeForContext(episode: Episode): string {
    return `
Episode #${episode.episodeNumber}: ${episode.title}
Description: ${episode.description}

Key Insights:
${episode.keyInsights?.map(insight => `- ${insight}`).join('\n') || 'N/A'}

Notable Quotes:
${episode.timestamps?.slice(0, 5).map(ts => `- ${ts.time}: "${ts.quote}"`).join('\n') || 'N/A'}

Tags: ${episode.tags?.join(', ') || 'N/A'}
`;
  }

  generateFollowUpQuestions(query: string, episodes: Episode[]): string[] {
    const followUps: string[] = [];
    
    if (episodes.length > 0) {
      episodes.slice(0, 2).forEach(episode => {
        if (episode.title.includes('Marketing')) {
          followUps.push('What are the latest marketing trends?');
          followUps.push('How can I improve my digital marketing strategy?');
        }
        if (episode.title.includes('Career') || episode.title.includes('Professional')) {
          followUps.push('What skills should I develop for career growth?');
          followUps.push('How can I transition to a new career?');
        }
        if (episode.title.includes('Leadership')) {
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

export const knowledgeService = new KnowledgeService();
