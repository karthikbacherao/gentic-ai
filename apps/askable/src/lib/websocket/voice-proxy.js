/**
 * WebSocket Proxy Server for Gemini Native Audio (JavaScript version)
 * 
 * This module handles WebSocket connections from clients and proxies them
 * to Google Gemini's WebSocket API, keeping the system prompt and API key
 * hidden on the server side.
 */

const WebSocket = require('ws');
const { Redis } = require('@upstash/redis');

// Simple logger wrapper for CommonJS
// In production, this could import the actual logger, but for now we'll use a simple wrapper
const createLogger = (prefix) => {
  const prefixStr = prefix ? `[${prefix}]` : '';
  return {
    debug: (message, ...args) => {
      if (process.env.ASKABLE_LOG_LEVEL !== 'off' && 
          (process.env.NODE_ENV === 'development' || process.env.ASKABLE_LOG_LEVEL === 'debug')) {
        console.debug(`${prefixStr} ${message}`, ...args);
      }
    },
    info: (message, ...args) => {
      if (process.env.ASKABLE_LOG_LEVEL !== 'off' && 
          process.env.ASKABLE_LOG_LEVEL !== 'error' && 
          process.env.ASKABLE_LOG_LEVEL !== 'warn') {
        console.info(`${prefixStr} ${message}`, ...args);
      }
    },
    warn: (message, ...args) => {
      if (process.env.ASKABLE_LOG_LEVEL !== 'off' && 
          process.env.ASKABLE_LOG_LEVEL !== 'error') {
        console.warn(`${prefixStr} ${message}`, ...args);
      }
    },
    error: (message, ...args) => {
      if (process.env.ASKABLE_LOG_LEVEL !== 'off') {
        console.error(`${prefixStr} ${message}`, ...args);
      }
    },
  };
};

const logger = createLogger('voice-proxy');

// Initialize Redis client
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_URL || 'https://frank-bonefish-33271.upstash.io',
  token: process.env.UPSTASH_REDIS_TOKEN || 'AYH3AAIncDE1NTI2MTUzNGEyMjg0ODYwYWM5YzlmYWU4MDU2OGNjYnAxMzMyNzE',
});

/**
 * Store session information (called from the proxy route)
 * Uses Redis for shared storage across processes
 */
async function storeSession(sessionId, info) {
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
async function getSession(sessionId) {
  try {
    const key = `askable:ws:session:${sessionId}`;
    const data = await redis.get(key);
    if (!data) {
      return null;
    }
    // Upstash Redis may auto-deserialize JSON, so handle both cases
    if (typeof data === 'string') {
      return JSON.parse(data);
    }
    // Already an object
    return data;
  } catch (error) {
    logger.error('Error getting session from Redis:', error);
    return null;
  }
}

/**
 * Handle WebSocket connection from client
 */
async function handleClientConnection(clientWs, sessionId) {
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
  
  let geminiWs = null;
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
      geminiWs.send(setupJson);
      setupSent = true;
      logger.debug('Setup message sent to Gemini', {
        messageLength: setupJson.length,
        model: setupMessage.setup.model,
        hasSystemPrompt: !!setupMessage.setup.system_instruction?.parts?.[0]?.text,
        systemPromptLength: setupMessage.setup.system_instruction?.parts?.[0]?.text?.length || 0,
      });
    });

    geminiWs.on('message', (data) => {
      try {
        const rawData = data.toString();
        logger.debug('Received message from Gemini', {
          dataLength: rawData.length,
          dataPreview: rawData.substring(0, 200),
        });
        
        const message = JSON.parse(rawData);
        
        // Handle both camelCase (v1beta) and snake_case (v1alpha) formats
        const serverContent = message.serverContent || message.server_content;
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
            const inlineData = part.inlineData || part.inline_data;
            const text = part.text;
            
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
            .filter((p) => p.text)
            .map((p) => p.text)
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
        message: error.message,
        code: error.code,
        type: error.type,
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
    clientWs.on('message', (data) => {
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

module.exports = {
  storeSession,
  getSession,
  handleClientConnection,
};

