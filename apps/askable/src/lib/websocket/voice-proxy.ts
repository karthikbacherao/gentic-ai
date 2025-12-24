/**
 * WebSocket Proxy Server for Gemini Native Audio
 * 
 * This module handles WebSocket connections from clients and proxies them
 * to Google Gemini's WebSocket API, keeping the system prompt and API key
 * hidden on the server side.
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

const logger = createLogger('voice-proxy');

interface SessionInfo {
  sessionId: string;
  siteId: string;
  fingerprint: string;
  systemPrompt: string;
  apiKey: string;
  model: string;
  language: string;
}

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
 * Handle WebSocket connection from client
 */
export async function handleClientConnection(clientWs: WebSocket, sessionId: string): Promise<void> {
  const session = await getSession(sessionId);
  
  if (!session) {
    logger.error('Session not found:', sessionId);
    clientWs.close(1008, 'Session not found');
    return;
  }

  logger.debug('Client connected:', {
    sessionId,
    siteId: session.siteId,
  });

  // Connect to Google Gemini WebSocket
  const geminiWsUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(session.apiKey)}`;
  
  logger.debug('Connecting to Gemini WebSocket:', {
    url: geminiWsUrl.replace(session.apiKey, '***REDACTED***'),
    model: session.model,
    hasApiKey: !!session.apiKey,
    apiKeyLength: session.apiKey?.length || 0,
  });
  
  let geminiWs: WebSocket | null = null;
  let setupSent = false;

  try {
    geminiWs = new WebSocket(geminiWsUrl);

    geminiWs.on('open', () => {
      logger.debug('Connected to Gemini WebSocket');
      
      // Send setup message immediately to activate Native Audio model features
      const setupMessage = {
        setup: {
          model: session.model,
          generation_config: {
            response_modalities: ['AUDIO'],
            speech_config: {
              voice_config: {
                prebuilt_voice_config: { voice_name: 'Puck' }
              }
            }
          },
          system_instruction: {
            parts: [{ text: session.systemPrompt }]
          }
        }
      };

      const setupJson = JSON.stringify(setupMessage);
      geminiWs!.send(setupJson);
      setupSent = true;
      logger.debug('Setup message sent to Gemini', {
        messageLength: setupJson.length,
        model: setupMessage.setup.model,
        hasSystemPrompt: !!setupMessage.setup.system_instruction?.parts?.[0]?.text,
        systemPromptLength: setupMessage.setup.system_instruction?.parts?.[0]?.text?.length || 0,
      });
    });

    geminiWs.on('message', (data: WebSocket.Data) => {
      try {
        const rawData = data.toString();
        logger.debug('Received message from Gemini', {
          dataLength: rawData.length,
          dataPreview: rawData.substring(0, 200),
        });
        
        const message = JSON.parse(rawData);
        
        // Handle both camelCase (v1beta) and snake_case (v1alpha) formats
        const serverContent = (message as any).serverContent || (message as any).server_content;
        const modelTurn = serverContent?.modelTurn || serverContent?.model_turn;
        const parts = modelTurn?.parts;
        const interrupted = serverContent?.interrupted;
        
        logger.debug('Parsed Gemini message', {
          hasServerContent: !!serverContent,
          hasModelTurn: !!modelTurn,
          hasParts: !!parts,
          partsCount: parts?.length || 0,
          interrupted: !!interrupted,
          messageKeys: Object.keys(message),
          serverContentKeys: serverContent ? Object.keys(serverContent) : [],
        });
        
        // Handle server_content with audio
        if (parts && Array.isArray(parts)) {
          // Extract audio data
          for (const part of parts) {
            // Handle both camelCase and snake_case
            const inlineData = (part as any).inlineData || (part as any).inline_data;
            const text = (part as any).text;
            
            logger.debug('Processing part', {
              hasInlineData: !!inlineData,
              hasText: !!text,
              inlineDataMimeType: inlineData?.mimeType || inlineData?.mime_type,
              inlineDataLength: inlineData?.data?.length || 0,
            });
            
            if (inlineData?.data) {
              // Forward audio to client
              const audioMessage = {
                type: 'audio',
                data: inlineData.data,
                mimeType: inlineData.mimeType || inlineData.mime_type || 'audio/pcm',
              };
              
              logger.debug('Forwarding audio to client', {
                dataLength: audioMessage.data.length,
                mimeType: audioMessage.mimeType,
              });
              
              if (clientWs.readyState === WebSocket.OPEN) {
                clientWs.send(JSON.stringify(audioMessage));
                logger.debug('Audio message sent to client');
              } else {
                logger.warn('Client WebSocket not open, cannot send audio', {
                  readyState: clientWs.readyState,
                });
              }
            }
          }
        }

        // Handle interruption
        if (interrupted) {
          const interruptMessage = {
            type: 'interrupted',
            stopAudio: true,
          };
          
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify(interruptMessage));
          }
        }

        // Handle text responses (optional)
        if (parts && Array.isArray(parts)) {
          const textParts = parts
            .filter((p: any) => p.text)
            .map((p: any) => p.text)
            .join('');
          
          if (textParts) {
            const textMessage = {
              type: 'text',
              text: textParts,
            };
            
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify(textMessage));
            }
          }
        }
      } catch (error) {
        logger.error('Error parsing Gemini message:', error);
      }
    });

    geminiWs.on('error', (error) => {
      logger.error('Gemini WebSocket error:', {
        message: (error as any).message,
        code: (error as any).code,
        type: (error as any).type,
        url: geminiWsUrl.replace(session.apiKey, '***REDACTED***'),
      });
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({
          type: 'error',
          message: 'Connection to AI service failed',
        }));
        clientWs.close();
      }
    });

    geminiWs.on('close', () => {
      logger.debug('Gemini WebSocket closed');
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.close();
      }
    });

    // Handle messages from client
    clientWs.on('message', (data: WebSocket.Data) => {
      if (!geminiWs || geminiWs.readyState !== WebSocket.OPEN) {
        logger.warn('Client sent message but Gemini not ready', {
          hasGeminiWs: !!geminiWs,
          geminiReadyState: geminiWs?.readyState,
        });
        return;
      }

      try {
        const rawData = data.toString();
        logger.debug('Received message from client', {
          dataLength: rawData.length,
          dataPreview: rawData.substring(0, 100),
        });
        
        const message = JSON.parse(rawData);
        logger.debug('Parsed client message', {
          type: message.type,
          hasAudio: !!message.audio,
          audioLength: message.audio?.length || 0,
        });
        
        // Handle audio chunks from client
        if (message.type === 'audio' && message.audio) {
          const realtimeInput = {
            realtime_input: {
              media_chunks: [
                {
                  mime_type: 'audio/pcm;rate=16000',
                  data: message.audio,
                },
              ],
            },
          };
          
          const inputJson = JSON.stringify(realtimeInput);
          logger.debug('Sending audio to Gemini', {
            messageLength: inputJson.length,
            audioDataLength: message.audio.length,
            mimeType: 'audio/pcm;rate=16000',
          });
          
          geminiWs.send(inputJson);
          logger.debug('Audio sent to Gemini successfully');
        }

        // Handle audio stream end
        if (message.type === 'audioStreamEnd') {
          const endMessage = {
            realtime_input: {
              audio_stream_end: true,
            },
          };
          
          logger.debug('Sending audio stream end to Gemini');
          geminiWs.send(JSON.stringify(endMessage));
          logger.debug('Audio stream end sent to Gemini');
        }
      } catch (error) {
        logger.error('Error handling client message:', error);
      }
    });

    clientWs.on('close', () => {
      logger.debug('Client disconnected');
      if (geminiWs) {
        geminiWs.close();
      }
    });

    clientWs.on('error', (error) => {
      logger.error('Client WebSocket error:', error);
      if (geminiWs) {
        geminiWs.close();
      }
    });

  } catch (error) {
    logger.error('Error creating Gemini connection:', error);
    clientWs.close(1011, 'Failed to connect to AI service');
  }
}

