"use client";

/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module hooks/gemini-live/useKnowledgeEnrichment
 *
 * Loads the ContraMinds knowledge base once and exposes helpers that enrich
 * user text with matching episodes and generate follow-up questions.
 * Every failure falls back to the original text / an empty list so the live
 * conversation never breaks because the knowledge service is unavailable.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { createLiveLogger } from '../../gemini/live-logger';
import {
  knowledgeService,
  type KnowledgeBase,
} from '../../services/knowledgeService';
import { buildKnowledgePrompt } from './knowledge-prompt';

const LOG_PREFIX = `[useKnowledgeEnrichment]`;

const log = createLiveLogger(LOG_PREFIX);

export interface KnowledgeEnrichment {
  knowledgeBase: KnowledgeBase | null;
  /** Returns a context-rich prompt, or `text` unchanged if nothing matches. */
  enhanceTextWithKnowledge: (text: string) => Promise<string>;
  /** Returns suggested follow-up questions; `[]` on any failure. */
  getKnowledgeBasedFollowUps: (query: string) => Promise<string[]>;
}

/**
 * Hook providing knowledge-base enrichment for Gemini Live conversations.
 *
 * @returns `{ knowledgeBase, enhanceTextWithKnowledge,
 *   getKnowledgeBasedFollowUps }`; helper identities are stable.
 *
 * Side effects: loads the knowledge base once on mount (network / file I/O).
 */
export function useKnowledgeEnrichment(): KnowledgeEnrichment {

  const [knowledgeBase, setKnowledgeBase] = useState<KnowledgeBase | null>(
    null,
  );

  useEffect(() => {
    const loadKnowledge = async (): Promise<void> => {
      try {
        const loaded = await knowledgeService.loadKnowledgeBase();
        setKnowledgeBase(loaded);
        log.debug(`Knowledge base loaded`, {
          episodes: loaded.episodes.length,
        });
      } catch (loadError) {
        log.error(`Failed to load knowledge base`, loadError);
      }
    };

    void loadKnowledge();
  }, []);

  const enhanceTextWithKnowledge = useCallback(
    async (text: string): Promise<string> => {

      if (!text) {
        return text;
      }

      try {
        const searchResult = await knowledgeService.searchKnowledge(text);
        if (searchResult.episodes.length === 0) {
          return text;
        }
        return buildKnowledgePrompt(text, searchResult.episodes);
      } catch (enhanceError) {
        log.error(`Error enhancing text with knowledge`, enhanceError);
        return text;
      }
    },
    [],
  );

  const getKnowledgeBasedFollowUps = useCallback(
    async (query: string): Promise<string[]> => {

      try {
        const searchResult = await knowledgeService.searchKnowledge(query);
        return knowledgeService.generateFollowUpQuestions(
          query,
          searchResult.episodes,
        );
      } catch (followUpError) {
        log.error(`Error generating follow-ups`, followUpError);
        return [];
      }
    },
    [],
  );

  return useMemo(
    () => ({
      knowledgeBase,
      enhanceTextWithKnowledge,
      getKnowledgeBasedFollowUps,
    }),
    [knowledgeBase, enhanceTextWithKnowledge, getKnowledgeBasedFollowUps],
  );
}
