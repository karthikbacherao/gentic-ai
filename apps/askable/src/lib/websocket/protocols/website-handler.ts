/**
 * Website Protocol Handler
 * 
 * Handles WebSocket connections from website clients.
 * Protocol: Custom JSON messages with audio chunks in base64.
 */

import WebSocket from 'ws';
import { createLogger } from '@/lib/utils/logger';
import { SessionInfo } from './types';
import { createGeminiConnection, GeminiConnection } from './gemini-connection';
import { WebsiteIncomingMessage } from './types';

const logger = createLogger('website-protocol');

export async function handleWebsiteConnection(
  clientWs: WebSocket,
  session: SessionInfo
): Promise<void> {
  logger.debug('Handling website protocol connection', {
    sessionId: session.sessionId,
    siteId: session.siteId,
  });

  let geminiConnection: GeminiConnection | null = null;

  // Create Gemini connection
  geminiConnection = createGeminiConnection(session, {
    onAudioReceived: (audioData: string, mimeType: string) => {
      // Forward audio to website client
      const audioMessage = {
        type: 'audio',
        data: audioData,
        mimeType: mimeType || 'audio/pcm',
      };
      
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(audioMessage));
        logger.debug('Audio forwarded to website client');
      }
    },
    onTextReceived: (text: string) => {
      // Forward text to website client (optional)
      const textMessage = {
        type: 'text',
        text: text,
      };
      
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(textMessage));
      }
    },
    onInterrupted: () => {
      // Notify client of interruption
      const interruptMessage = {
        type: 'interrupted',
        stopAudio: true,
      };
      
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(interruptMessage));
      }
    },
    onError: (error: Error) => {
      logger.error('Gemini connection error:', error);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({
          type: 'error',
          message: 'Connection to AI service failed',
        }));
        clientWs.close();
      }
    },
    onClose: () => {
      logger.debug('Gemini connection closed');
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.close();
      }
    },
  });

  // Handle messages from website client
  clientWs.on('message', (data: WebSocket.Data) => {
    try {
      const rawData = data.toString();
      const message: WebsiteIncomingMessage = JSON.parse(rawData);
      
      logger.debug('Received website message', {
        type: message.type,
        hasAudio: 'audio' in message && !!message.audio,
      });
      
      if (message.type === 'audio' && message.audio) {
        // Website sends audio in 16kHz PCM format (already correct for Gemini)
        geminiConnection?.sendAudio(message.audio, 16000);
      } else if (message.type === 'audioStreamEnd') {
        geminiConnection?.sendAudioStreamEnd();
      }
    } catch (error) {
      logger.error('Error handling website message:', error);
    }
  });

  clientWs.on('close', () => {
    logger.debug('Website client disconnected');
    geminiConnection?.close();
  });

  clientWs.on('error', (error) => {
    logger.error('Website client WebSocket error:', error);
    geminiConnection?.close();
  });
}

