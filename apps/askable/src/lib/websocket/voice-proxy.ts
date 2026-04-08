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
import { createLogger } from '@/lib/utils/logger';
import { SessionInfo } from './protocols/types';
import { handleWebsiteConnection } from './protocols/website-handler';
import { handleExotelConnection } from './protocols/exotel-handler';
import { handleTwilioConnection } from './protocols/twilio-handler';
import { ProtocolType } from './protocols/types';
import { getSession } from './session-storage';

const logger = createLogger('voice-proxy');

/**
 * Detect protocol type from WebSocket request
 */
export function detectProtocol(req: { url?: string; headers?: Record<string, string | string[] | undefined> }): ProtocolType {
  const url = req.url || '';
  const userAgent = (req.headers?.['user-agent'] as string) || '';
  
  // Check URL path for explicit protocol endpoints
  if (url.includes('/twilio') || url.includes('twilio=true')) {
    return 'twilio';
  }

  if (url.includes('/exotel') || url.includes('exotel=true')) {
    return 'exotel';
  }
  
  // Check User-Agent for telephony provider
  if (userAgent.toLowerCase().includes('twilio')) {
    return 'twilio';
  }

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
  req?: { url?: string; headers?: Record<string, string | string[] | undefined>; sampleRate?: number; phoneNumber?: string | null }
): Promise<void> {
  const session = await getSession(sessionId);
  
  if (!session) {
    logger.error('Session not found:', sessionId);
    clientWs.close(1008, 'Session not found');
    return;
  }

  // Detect protocol if not explicitly provided
  const detectedProtocol = protocol || (req ? detectProtocol(req) : 'website');
  
  // Extract sample rate from req (for Exotel connections)
  const sampleRate = req?.sampleRate || 8000;
  
  // Extract phone number from req (for Exotel connections)
  const phoneNumber = req?.phoneNumber || null;
  
  logger.debug('Client connected:', {
    sessionId,
    siteId: session.siteId,
    protocol: detectedProtocol,
    sampleRate: detectedProtocol === 'exotel' ? sampleRate : undefined,
    phoneNumber: detectedProtocol === 'exotel' ? phoneNumber : undefined,
  });

  // Route to appropriate protocol handler
  try {
    if (detectedProtocol === 'exotel' || detectedProtocol === 'twilio') {
      // Exotel may not have session initially (comes from start message)
      if (detectedProtocol === 'twilio') {
        await handleTwilioConnection(clientWs, session || null, undefined, sampleRate, phoneNumber);
      } else {
        await handleExotelConnection(clientWs, session || null, undefined, sampleRate, phoneNumber);
      }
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

