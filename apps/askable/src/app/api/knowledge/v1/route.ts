import { NextRequest } from 'next/server';
import { loadKnowledgeBase, searchKnowledge, formatEpisodeForContext } from '@repo/lib/utils/knowledgeParser';

export async function GET(req: NextRequest) {
  try {
    const knowledgeBase = await loadKnowledgeBase();
    
    return Response.json({
      success: true,
      podcastInfo: knowledgeBase.podcastInfo,
      totalEpisodes: knowledgeBase.episodes.length,
      episodes: knowledgeBase.episodes.map(ep => ({
        title: ep.title,
        episodeNumber: ep.episodeNumber,
        description: ep.description,
        keyInsights: ep.keyInsights,
        timestamps: ep.timestamps,
        tags: ep.tags,
        content: ep.content
      }))
    });
  } catch (error) {
    console.error('Error loading v1 knowledge base:', error);
    return Response.json({ 
      success: false,
      error: 'Failed to load knowledge base' 
    }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { query } = await req.json();
    
    if (!query) {
      return Response.json({ 
        success: false,
        error: 'Query is required' 
      }, { status: 400 });
    }

    const knowledgeBase = await loadKnowledgeBase();
    const relevantEpisodes = searchKnowledge(query, knowledgeBase);
    
    return Response.json({
      success: true,
      query,
      episodes: relevantEpisodes.map(ep => ({
        title: ep.title,
        episodeNumber: ep.episodeNumber,
        description: ep.description,
        keyInsights: ep.keyInsights,
        timestamps: ep.timestamps,
        tags: ep.tags,
        content: ep.content
      })),
      context: relevantEpisodes.length > 0 ? relevantEpisodes.slice(0, 3).map(formatEpisodeForContext).join('\n---\n') : ''
    });
  } catch (error) {
    console.error('Error searching v1 knowledge base:', error);
    return Response.json({ 
      success: false,
      error: 'Failed to search knowledge base' 
    }, { status: 500 });
  }
}
