import { NextRequest } from 'next/server';
import { loadKnowledgeBase, searchKnowledge, formatEpisodeForContext } from '@repo/lib/utils/knowledgeParser';

export async function GET(req: NextRequest) {
  try {
    const knowledgeBase = await loadKnowledgeBase();
    
    return Response.json({
      podcastInfo: knowledgeBase.podcastInfo,
      totalEpisodes: knowledgeBase.episodes.length,
      sampleEpisodes: knowledgeBase.episodes.slice(0, 3).map(ep => ({
        title: ep.title,
        episodeNumber: ep.episodeNumber,
        keyInsights: ep.keyInsights?.slice(0, 3)
      })),
      searchTest: {
        query: 'marketing',
        results: searchKnowledge('marketing', knowledgeBase).slice(0, 2).map(ep => ({
          title: ep.title,
          episodeNumber: ep.episodeNumber
        }))
      }
    });
  } catch (error) {
    console.error('Error testing knowledge base:', error);
    return Response.json({ error: 'Failed to load knowledge base' }, { status: 500 });
  }
}
