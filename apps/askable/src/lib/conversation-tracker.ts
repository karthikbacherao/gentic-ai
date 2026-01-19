/**
 * Client-Side Conversation Tracker
 * 
 * Tracks conversation transcripts for website agents using useGeminiLive* hooks.
 * Collects user inputs and agent responses, then sends them to the server
 * for summary generation when the conversation ends.
 * 
 * This module is designed to work with:
 * - useGeminiLiveText
 * - useGeminiLiveTextV2
 * - useGeminiLiveNative
 * 
 * Note: This is for client-side tracking. For backend WebSocket agents,
 * conversation tracking is handled automatically in website-handler.ts.
 * Both approaches use the shared conversation-summary.ts module for
 * summary generation.
 * 
 * Usage:
 * ```typescript
 * const tracker = useConversationTracker({
 *   sessionId: 'unique-session-id',
 *   agentId: 'agent-123',
 *   tenantId: 'tenant-456',
 *   onConversationEnd: (transcript) => {
 *     // Optionally handle transcript before sending
 *   }
 * });
 * 
 * // Track user input
 * tracker.trackUserInput('Hello');
 * 
 * // Track agent response
 * tracker.trackAgentResponse('Hi there! How can I help?');
 * 
 * // End conversation and generate summary
 * tracker.endConversation();
 * ```
 */

import { useCallback, useRef, useEffect } from 'react';
import { createLogger } from '@/lib/utils/logger';

const logger = createLogger('conversation-tracker');

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface ConversationTrackerOptions {
  sessionId: string;
  agentId?: string;
  tenantId?: string;
  visitorId?: string;
  visitorInfo?: {
    ipAddress?: string;
    userAgent?: string;
    referrer?: string;
    location?: string;
  };
  apiKey?: string; // API key for summary generation (optional, will be fetched from server if not provided)
  onConversationEnd?: (transcript: ConversationMessage[]) => void | Promise<void>;
  autoEndOnDisconnect?: boolean; // Automatically end conversation when disconnected (default: true)
}

export interface ConversationTracker {
  trackUserInput: (content: string) => void;
  trackAgentResponse: (content: string) => void;
  endConversation: () => Promise<void>;
  getTranscript: () => ConversationMessage[];
  clearTranscript: () => void;
  isActive: () => boolean;
}

/**
 * Hook to track conversation for website agents
 * 
 * @param options - Configuration options for conversation tracking
 * @returns Conversation tracker instance
 */
export function useConversationTracker(
  options: ConversationTrackerOptions
): ConversationTracker {
  const {
    sessionId,
    agentId,
    tenantId,
    visitorId,
    visitorInfo,
    apiKey,
    onConversationEnd,
    autoEndOnDisconnect = true,
  } = options;

  // Use refs to persist data across renders - these will only be initialized once
  const transcriptRef = useRef<ConversationMessage[]>([]);
  const startTimeRef = useRef<number>(Date.now());
  const isActiveRef = useRef<boolean>(true);
  const hasEndedRef = useRef<boolean>(false);

  // Generate visitor ID if not provided (only once)
  const effectiveVisitorId = useRef<string>(
    visitorId || `visitor-${sessionId}-${Date.now()}`
  );

  // Log tracker initialization (only on first render)
  if (!transcriptRef.current.length && !hasEndedRef.current) {
    logger.info('🆕 Conversation tracker initialized', {
      sessionId,
      agentId,
      tenantId,
      visitorId: effectiveVisitorId.current,
    });
  }

  // Track user input
  const trackUserInput = useCallback((content: string) => {
    if (!isActiveRef.current || hasEndedRef.current || !content?.trim()) {
      logger.debug('Skipping user input tracking', {
        sessionId,
        isActive: isActiveRef.current,
        hasEnded: hasEndedRef.current,
        hasContent: !!content?.trim(),
      });
      return;
    }

    const message: ConversationMessage = {
      role: 'user',
      content: content.trim(),
      timestamp: Date.now(),
    };

    transcriptRef.current.push(message);
    logger.info('✅ User input tracked', {
      sessionId,
      contentLength: content.length,
      contentPreview: content.substring(0, 100),
      messageCount: transcriptRef.current.length,
    });
  }, [sessionId]);

  // Track agent response
  const trackAgentResponse = useCallback((content: string) => {
    if (!isActiveRef.current || hasEndedRef.current || !content?.trim()) {
      logger.debug('Skipping agent response tracking', {
        sessionId,
        isActive: isActiveRef.current,
        hasEnded: hasEndedRef.current,
        hasContent: !!content?.trim(),
      });
      return;
    }

    const message: ConversationMessage = {
      role: 'assistant',
      content: content.trim(),
      timestamp: Date.now(),
    };

    transcriptRef.current.push(message);
    logger.info('✅ Agent response tracked', {
      sessionId,
      contentLength: content.length,
      contentPreview: content.substring(0, 100),
      messageCount: transcriptRef.current.length,
    });
  }, [sessionId]);

  // End conversation and generate summary
  const endConversation = useCallback(async () => {
    if (hasEndedRef.current) {
      logger.debug('Conversation already ended', { sessionId });
      return;
    }

    const transcript = transcriptRef.current;
    const duration = Date.now() - startTimeRef.current;

    logger.info('Ending conversation', {
      sessionId,
      messageCount: transcript.length,
      duration,
      transcriptPreview: transcript.slice(0, 2).map(m => ({ role: m.role, contentLength: m.content.length })),
    });

    // Mark as ended AFTER logging (so we can see the state)
    hasEndedRef.current = true;
    isActiveRef.current = false;

    // Call optional callback
    if (onConversationEnd) {
      try {
        await onConversationEnd(transcript);
      } catch (error) {
        logger.error('Error in onConversationEnd callback', {
          error: error instanceof Error ? error.message : String(error),
          sessionId,
        });
      }
    }

    // Only send to server if we have messages
    if (transcript.length === 0) {
      logger.warn('⚠️ No messages to summarize - conversation ended without any tracked messages', { 
        sessionId,
        duration,
        isActive: isActiveRef.current,
        hasEnded: hasEndedRef.current,
      });
      return;
    }

    logger.info('📤 Preparing to send conversation summary', {
      sessionId,
      messageCount: transcript.length,
      duration,
      transcriptPreview: transcript.slice(0, 3).map(m => ({ role: m.role, contentLength: m.content.length })),
    });

    // Send conversation log to server for summary generation
    try {
      logger.info('Sending conversation summary request to API', {
        sessionId,
        messageCount: transcript.length,
        duration,
        agentId,
        tenantId,
      });

      const response = await fetch('/api/conversations/summarize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionId,
          agentId,
          tenantId,
          visitorId: effectiveVisitorId.current,
          visitorInfo,
          transcript: transcript.map((msg) => ({
            role: msg.role,
            content: msg.content,
          })),
          duration,
          conversationType: 'website',
          apiKey, // Optional: if provided, use it; otherwise server will fetch from agent config
        }),
      });

      logger.debug('Conversation summary API response received', {
        sessionId,
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData.error || `Failed to generate summary: ${response.statusText}`;
        logger.error('Conversation summary API returned error', {
          sessionId,
          status: response.status,
          error: errorMessage,
          errorData,
        });
        throw new Error(errorMessage);
      }

      const result = await response.json();
      logger.info('✅ Conversation summary generated successfully', {
        sessionId,
        summaryId: result.summaryId,
        messageCount: transcript.length,
        duration,
      });
    } catch (error) {
      logger.error('❌ Failed to generate conversation summary', {
        error: error instanceof Error ? error.message : String(error),
        errorStack: error instanceof Error ? error.stack : undefined,
        sessionId,
        messageCount: transcript.length,
        duration,
      });
      // Don't throw - this is a background operation
    }
  }, [
    sessionId,
    agentId,
    tenantId,
    visitorInfo,
    apiKey,
    onConversationEnd,
  ]);

  // Get current transcript
  const getTranscript = useCallback(() => {
    return [...transcriptRef.current];
  }, []);

  // Clear transcript
  const clearTranscript = useCallback(() => {
    transcriptRef.current = [];
    startTimeRef.current = Date.now();
    logger.debug('Transcript cleared', { sessionId });
  }, [sessionId]);

  // Check if tracker is active
  const isActive = useCallback(() => {
    return isActiveRef.current && !hasEndedRef.current;
  }, []);

  // Auto-end on page unload if enabled
  useEffect(() => {
    if (!autoEndOnDisconnect) {
      return;
    }

    const handleBeforeUnload = () => {
      if (isActiveRef.current && !hasEndedRef.current) {
        // Use sendBeacon for reliability during page unload
        const transcript = transcriptRef.current;
        if (transcript.length > 0) {
          const duration = Date.now() - startTimeRef.current;
          const payload = JSON.stringify({
            sessionId,
            agentId,
            tenantId,
            visitorId: effectiveVisitorId.current,
            visitorInfo,
            transcript: transcript.map((msg) => ({
              role: msg.role,
              content: msg.content,
            })),
            duration,
            conversationType: 'website',
            apiKey,
          });

          // Use sendBeacon for reliable delivery during page unload
          navigator.sendBeacon(
            '/api/conversations/summarize',
            new Blob([payload], { type: 'application/json' })
          );
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [
    autoEndOnDisconnect,
    sessionId,
    agentId,
    tenantId,
    visitorInfo,
    apiKey,
  ]);

  return {
    trackUserInput,
    trackAgentResponse,
    endConversation,
    getTranscript,
    clearTranscript,
    isActive,
  };
}

/**
 * Generate a unique session ID for client-side conversations
 * 
 * @returns Unique session ID
 */
export function generateSessionId(): string {
  return `website-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

/**
 * Get visitor information from browser
 * 
 * @returns Visitor information object
 */
export function getVisitorInfo(): {
  userAgent?: string;
  referrer?: string;
  location?: string;
} {
  if (typeof window === 'undefined') {
    return {};
  }

  return {
    userAgent: navigator.userAgent,
    referrer: document.referrer || undefined,
    location: window.location.href,
  };
}
