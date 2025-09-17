import fs from 'fs';
import path from 'path';

export interface Episode {
  title: string;
  episodeNumber: string;
  date: string;
  duration: string;
  description: string;
  keyInsights: string[];
  timestamps: Array<{
    time: string;
    quote: string;
  }>;
  guest: string;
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

export function parseKnowledgeMarkdown(content: string): KnowledgeBase {
  const lines = content.split('\n');
  const episodes: Episode[] = [];
  
  let currentEpisode: Partial<Episode> = {};
  let currentSection = '';
  let isInTimestamps = false;
  let isInKeyInsights = false;
  
  // Extract podcast info from the beginning
  const podcastInfo = {
    name: 'ContraMinds Podcast',
    host: 'Sivaraman Swaminathan (Swami)',
    description: 'Unlocking Personal Growth and Professional Excellence'
  };
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Skip empty lines and subscription info
    if (!line || line.startsWith('To subscribe to this podcast')) continue;
    
    // Detect episode titles (format: "Title (#XXX)" or just "Title")
    const episodeMatch = line.match(/^(.+?)\s+\(#(\d+)\)$/) || line.match(/^(.+?)\s+\(#(\d+)\)/);
    if (episodeMatch) {
      // Save previous episode if exists
      if (currentEpisode.title) {
        episodes.push(currentEpisode as Episode);
      }
      
      // Start new episode
      currentEpisode = {
        title: episodeMatch[1],
        episodeNumber: episodeMatch[2],
        keyInsights: [],
        timestamps: [],
        tags: [],
        content: ''
      };
      currentSection = '';
      isInTimestamps = false;
      isInKeyInsights = false;
      continue;
    }
    
    // Also detect lines that look like episode titles without episode numbers
    if (line.length > 20 && !line.includes('(') && !line.includes('http') && !line.includes('@') && 
        !line.includes('Selected Links') && !line.includes('Follow Us') && !line.includes('Subscribe') &&
        !line.match(/^\d{2}:\d{2}:\d{2}/) && !line.match(/^\d+\./) && 
        !line.includes('Key Insights') && !line.includes('Timestamps') && 
        !line.includes('ContraMinds Podcast') && !line.includes('Hosted by')) {
      
      // If we don't have a current episode or this looks like a new episode title
      if (!currentEpisode.title || (currentEpisode.title && line.length > currentEpisode.title.length)) {
        // Save previous episode if exists
        if (currentEpisode.title) {
          episodes.push(currentEpisode as Episode);
        }
        
        // Start new episode
        currentEpisode = {
          title: line,
          episodeNumber: String(episodes.length + 1),
          keyInsights: [],
          timestamps: [],
          tags: [],
          content: ''
        };
        currentSection = '';
        isInTimestamps = false;
        isInKeyInsights = false;
        continue;
      }
    }
    
    // Detect date and duration
    if (line.match(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun),/)) {
      currentEpisode.date = line;
      continue;
    }
    
    if (line.match(/\d+\s+minutes$/)) {
      currentEpisode.duration = line;
      continue;
    }
    
    // Detect key insights section
    if (line.includes('Key Insights:') || line.includes('5-Point Summary') || line.includes('Marketing Insights')) {
      isInKeyInsights = true;
      isInTimestamps = false;
      continue;
    }
    
    // Detect timestamps section
    if (line.includes('Timestamps') || line.match(/^\d{2}:\d{2}:\d{2}/)) {
      isInTimestamps = true;
      isInKeyInsights = false;
      continue;
    }
    
    // Detect guest information
    if (line.includes('About ') || line.includes('In this episode')) {
      currentSection = 'description';
      currentEpisode.description = line;
      continue;
    }
    
    // Process content based on current section
    if (currentEpisode.title) {
      if (isInKeyInsights && line.match(/^\d+\./)) {
        currentEpisode.keyInsights?.push(line);
      } else if (isInTimestamps && line.match(/^\d{2}:\d{2}:\d{2}/)) {
        const timestampMatch = line.match(/^(\d{2}:\d{2}:\d{2})\s+"(.+)"$/);
        if (timestampMatch) {
          currentEpisode.timestamps?.push({
            time: timestampMatch[1],
            quote: timestampMatch[2]
          });
        }
      } else if (line.includes('#')) {
        // Extract tags
        const tagMatch = line.match(/#(\w+)/g);
        if (tagMatch) {
          currentEpisode.tags?.push(...tagMatch.map(tag => tag.substring(1)));
        }
      } else if (line && !line.startsWith('Selected Links') && !line.startsWith('Follow Us') && !line.startsWith('Subscribe')) {
        // Add to content
        currentEpisode.content += line + '\n';
      }
    }
  }
  
  // Add the last episode
  if (currentEpisode.title) {
    episodes.push(currentEpisode as Episode);
  }
  
  return {
    podcastInfo,
    episodes
  };
}

export function loadKnowledgeBase(): KnowledgeBase {
  try {
    // Try multiple possible paths
    const possiblePaths = [
      path.join(process.cwd(), 'apps/askable/src/app/chat/knowledge.md'),
      path.join(process.cwd(), 'src/app/chat/knowledge.md'),
      path.join(__dirname, '../../../../apps/askable/src/app/chat/knowledge.md'),
      path.join(__dirname, '../../../../../apps/askable/src/app/chat/knowledge.md')
    ];
    
    let content = '';
    for (const knowledgePath of possiblePaths) {
      try {
        content = fs.readFileSync(knowledgePath, 'utf-8');
        console.log('Successfully loaded knowledge from:', knowledgePath);
        break;
      } catch (e) {
        console.log('Failed to load from:', knowledgePath);
      }
    }
    
    if (!content) {
      throw new Error('Could not find knowledge.md file');
    }
    
    return parseKnowledgeMarkdown(content);
  } catch (error) {
    console.error('Error loading knowledge base:', error);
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

export function searchKnowledge(query: string, knowledgeBase: KnowledgeBase): Episode[] {
  const searchTerms = query.toLowerCase().split(' ').filter(term => term.length > 2);
  
  return knowledgeBase.episodes.filter(episode => {
    const searchableText = [
      episode.title,
      episode.description,
      episode.content,
      ...(episode.keyInsights || []),
      ...(episode.tags || [])
    ].join(' ').toLowerCase();
    
    return searchTerms.some(term => searchableText.includes(term));
  });
}

export function formatEpisodeForContext(episode: Episode): string {
  return `
Episode #${episode.episodeNumber}: ${episode.title}
Guest: ${episode.guest || 'Various'}
Duration: ${episode.duration}
Date: ${episode.date}

Description: ${episode.description}

Key Insights:
${episode.keyInsights?.map(insight => `- ${insight}`).join('\n') || 'N/A'}

Notable Quotes:
${episode.timestamps?.slice(0, 5).map(ts => `- ${ts.time}: "${ts.quote}"`).join('\n') || 'N/A'}

Tags: ${episode.tags?.join(', ') || 'N/A'}
`;
}
