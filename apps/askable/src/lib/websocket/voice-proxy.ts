/**
 * WebSocket Proxy Server for Gemini Native Audio
 * 
 * This module handles WebSocket connections from clients and proxies them
 * to Google Gemini's WebSocket API, keeping the system prompt and API key
 * hidden on the server side.
 * 
 * Supports two protocols:
 * 1. Website protocol - Custom JSON messages from web clients
 * 2. Exotel protocol - Event-based messages from Exotel IP telephony
 * 
 * Usage: This should be integrated with a custom Next.js server or
 * a separate WebSocket server process.
 * 
 * Note: The JavaScript version (voice-proxy.js) is used by the custom server.
 * This TypeScript version exports the same functions for use in TypeScript code.
 */

import WebSocket from 'ws';
import redis from '@/lib/redis';
import { createLogger } from '@/lib/utils/logger';
import { SessionInfo } from './protocols/types';
import { handleWebsiteConnection } from './protocols/website-handler';
import { handleExotelConnection } from './protocols/exotel-handler';
import { ProtocolType } from './protocols/types';

const logger = createLogger('voice-proxy');

/**
 * Store session information (called from the proxy route)
 * Uses Redis for shared storage across processes
 */
export async function storeSession(sessionId: string, info: SessionInfo): Promise<void> {
  try {
    const key = `askable:ws:session:${sessionId}`;
    // Store for 1 hour
    await redis.set(key, JSON.stringify(info), { ex: 3600 });
  } catch (error) {
    logger.error('Error storing session in Redis:', error);
    throw error;
  }
}

/**
 * Get session information
 * Uses Redis for shared storage across processes
 */
export async function getSession(sessionId: string): Promise<SessionInfo | null> {
  try {
    const key = `askable:ws:session:${sessionId}`;
    const data = await redis.get<string | SessionInfo>(key);
    if (!data) {
      return null;
    }
    // Upstash Redis may auto-deserialize JSON, so handle both cases
    if (typeof data === 'string') {
      return JSON.parse(data) as SessionInfo;
    }
    // Already an object (auto-deserialized by Upstash)
    return data as SessionInfo;
  } catch (error) {
    logger.error('Error getting session from Redis:', error);
    return null;
  }
}

/**
 * Detect protocol type from WebSocket request
 */
export function detectProtocol(req: { url?: string; headers?: Record<string, string | string[] | undefined> }): ProtocolType {
  const url = req.url || '';
  const userAgent = (req.headers?.['user-agent'] as string) || '';
  
  // Check URL path for Exotel endpoint
  if (url.includes('/exotel') || url.includes('exotel=true')) {
    return 'exotel';
  }
  
  // Check User-Agent for Exotel
  if (userAgent.toLowerCase().includes('exotel')) {
    return 'exotel';
  }
  
  // Default to website protocol
  return 'website';
}

/**
 * Handle WebSocket connection from client
 * Routes to appropriate protocol handler based on connection type
 */
export async function handleClientConnection(
  clientWs: WebSocket,
  sessionId: string,
  protocol?: ProtocolType,
  req?: { url?: string; headers?: Record<string, string | string[] | undefined> }
): Promise<void> {
  const session = await getSession(sessionId);
  
  if (!session) {
    logger.error('Session not found:', sessionId);
    clientWs.close(1008, 'Session not found');
    return;
  }

  // Detect protocol if not explicitly provided
  const detectedProtocol = protocol || (req ? detectProtocol(req) : 'website');
  
  logger.debug('Client connected:', {
    sessionId,
    siteId: session.siteId,
    protocol: detectedProtocol,
  });

  // Route to appropriate protocol handler
  try {
    if (detectedProtocol === 'exotel') {
      // Exotel may not have session initially (comes from start message)
      await handleExotelConnection(clientWs, session || null);
    } else {
      // Website protocol requires session
      if (!session) {
        logger.error('Session required for website protocol');
        clientWs.close(1008, 'Session not found');
        return;
      }
      await handleWebsiteConnection(clientWs, session);
    }
  } catch (error) {
    logger.error('Error handling client connection:', error);
    clientWs.close(1011, 'Failed to handle connection');
  }
}

