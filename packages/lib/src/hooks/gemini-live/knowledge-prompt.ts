/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module hooks/gemini-live/knowledge-prompt
 *
 * Pure prompt builder that wraps a user question with ContraMinds podcast
 * context. Kept free of React so it can be unit tested and reused.
 */

import {
  knowledgeService,
  type Episode,
} from '../../services/knowledgeService';

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

/** Maximum number of matching episodes embedded in one prompt. */
export const MAX_KNOWLEDGE_EPISODES = 3;

const EPISODE_SEPARATOR = `\n---\n`;

const COACH_PREAMBLE = `You are an AI coach with access to the ContraMinds
Podcast knowledge base. Respond as an expert coach would by understanding the
user's query and responding knoweledgeably but use the knowledge base from the
podcasts to enhance your responses. Provide relevant tidbits and insights from
the podcasts to keep the user engaged. This podcast features conversations
with successful professionals, entrepreneurs, and leaders about personal
growth, professional excellence, marketing, and business strategies.`;

const INSIGHTS_HEADER = `\n\nBased on the ContraMinds Podcast knowledge base,
here are relevant insights:\n\n`;

const INSIGHTS_USAGE_HINT = `\n\nPlease use this information to provide
factual, detailed answers. If the question is about topics covered in these
episodes, reference specific insights, quotes, or timestamps when relevant.`;

const RESPONSE_GUIDANCE = `Please provide a helpful, detailed response. If the
question relates to topics covered in the podcast episodes, reference specific
insights, quotes, or examples from the relevant episodes. Be factual and cite
specific episodes when appropriate.`;

// ---------------------------------------------------------------------------
// Builder
// ---------------------------------------------------------------------------

/**
 * Wraps the user's text with podcast context so the model answers from the
 * knowledge base.
 *
 * @param userText - The user's question, as typed or transcribed.
 * @param episodes - Episodes matching the question, best match first.
 * @returns Full prompt: coach preamble, up to `MAX_KNOWLEDGE_EPISODES`
 *   formatted episodes, the question, and response guidance.
 *
 * Invariants:
 *
 * - `episodes` is non-empty; callers return the raw text when nothing matched.
 * - Only the first `MAX_KNOWLEDGE_EPISODES` episodes are used.
 */
export function buildKnowledgePrompt(
  userText: string,
  episodes: Episode[],
): string {

  const episodeContext = episodes
    .slice(0, MAX_KNOWLEDGE_EPISODES)
    .map((episode) => knowledgeService.formatEpisodeForContext(episode))
    .join(EPISODE_SEPARATOR);
  const context = INSIGHTS_HEADER + episodeContext + INSIGHTS_USAGE_HINT;

  return `${COACH_PREAMBLE}\n\n${context}\n\n` +
    `User Question: ${userText}\n\n${RESPONSE_GUIDANCE}`;
}
