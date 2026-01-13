/**
 * WebSocket Proxy Server for Gemini Native Audio (JavaScript version)
 * 
 * This module handles WebSocket connections from clients and proxies them
 * to Google Gemini's WebSocket API, keeping the system prompt and API key
 * hidden on the server side.
 */

// Register ts-node for TypeScript support (needed for dynamic imports of .ts files)
if (!process.env.TS_NODE_REGISTERED) {
  try {
    // Register tsconfig-paths FIRST to handle @/ path aliases
    // This must be done before ts-node registration
    try {
      // Use the register function directly
      require('tsconfig-paths/register');
    } catch (e) {
      // If that doesn't work, try manual registration
      try {
        const tsConfigPaths = require('tsconfig-paths');
        const tsConfig = require('../../tsconfig.json');
        const baseUrl = tsConfig.compilerOptions?.baseUrl || '.';
        const paths = tsConfig.compilerOptions?.paths || {};
        
        tsConfigPaths.register({
          baseUrl: baseUrl,
          paths: paths,
        });
      } catch (e2) {
        console.warn('[voice-proxy] tsconfig-paths not available, path aliases may not work:', e2.message);
      }
    }
    
    require('ts-node').register({
      transpileOnly: true,
      compilerOptions: {
        module: 'commonjs',
        moduleResolution: 'node', // Override bundler resolution from tsconfig
        target: 'es2020',
        esModuleInterop: true,
        allowSyntheticDefaultImports: true,
        skipLibCheck: true,
        resolveJsonModule: true,
        jsx: 'preserve',
        allowJs: true,
        baseUrl: '.',
        paths: {
          '@/*': ['./src/*'],
          '@repo/ui/*': ['../../packages/ui/*'],
          '@repo/lib/*': ['../../packages/lib/*'],
          '@repo/themes/*': ['../../packages/themes/*'],
        },
      },
      // Don't use project tsconfig to avoid conflicts with bundler moduleResolution
      skipProject: true,
    });
    process.env.TS_NODE_REGISTERED = 'true';
  } catch (e) {
    // ts-node not available, will need to use compiled JS or handle differently
    console.warn('[voice-proxy] ts-node not available, TypeScript imports may fail:', e.message);
  }
}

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
 * Detect protocol type from WebSocket request
 */
function detectProtocol(req) {
  const url = req?.url || '';
  const userAgent = req?.headers?.['user-agent'] || '';
  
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
async function handleClientConnection(clientWs, sessionId, protocol, req) {
  // Detect protocol if not explicitly provided
  const detectedProtocol = protocol || (req ? detectProtocol(req) : 'website');
  
  logger.debug('Client connected:', {
    sessionId,
    protocol: detectedProtocol,
  });

  // Route Exotel to JavaScript handler
  if (detectedProtocol === 'exotel') {
    try {
      // Use regular require for JavaScript version
      const { handleExotelConnection } = require('./protocols/exotel-handler.js');
      
      if (!handleExotelConnection || typeof handleExotelConnection !== 'function') {
        throw new Error('handleExotelConnection not found or not a function');
      }
      
      const session = await getSession(sessionId);
      
      // Extract sample rate from req (defaults to 8000)
      const sampleRate = req?.sampleRate || 8000;
      
      // Extract phone number from req (from URL path)
      const phoneNumber = req?.phoneNumber || null;
      
      logger.debug('Routing to Exotel handler', {
        sessionId,
        hasSession: !!session,
        sampleRate,
        phoneNumber,
      });
      
      await handleExotelConnection(clientWs, session || null, undefined, sampleRate, phoneNumber);
      return;
    } catch (error) {
      logger.error('Failed to load Exotel handler:', {
        error: error.message,
        stack: error.stack,
      });
      // WebSocket close message must be <= 123 bytes
      const shortError = error.message.length > 110 
        ? error.message.substring(0, 107) + '...' 
        : error.message;
      clientWs.close(1011, shortError);
      return;
    }
  }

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
  let initialMessageSent = false;
  const messageQueue = []; // Queue for messages received before Gemini is ready

  // Helper function to process queued messages
  const processMessageQueue = () => {
    if (!geminiWs || geminiWs.readyState !== WebSocket.OPEN) {
      return;
    }
    
    while (messageQueue.length > 0) {
      const queuedMessage = messageQueue.shift();
      if (queuedMessage && geminiWs && geminiWs.readyState === WebSocket.OPEN) {
        geminiWs.send(queuedMessage);
        logger.debug('Sent queued message to Gemini', {
          remainingInQueue: messageQueue.length,
        });
      }
    }
  };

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
        
        // Send initial message after setup is confirmed (first message from Gemini)
        if (setupSent && !initialMessageSent && geminiWs && geminiWs.readyState === WebSocket.OPEN) {
          initialMessageSent = true;
          const initialMessage = {
            realtime_input: {
              text: "You're now connected with the user. Start by introducing yourself."
            }
          };
          
          const initialJson = JSON.stringify(initialMessage);
          geminiWs.send(initialJson);
          logger.debug('Initial conversation message sent to Gemini', {
            message: initialMessage.realtime_input.text,
          });
          
          // After initial message is sent, process any queued client messages
          logger.debug('Processing queued messages after initial message', {
            queuedCount: messageQueue.length,
          });
          processMessageQueue();
        }
        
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
        
        // Prepare message to send to Gemini
        let messageToSend = null;
        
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
          
          messageToSend = JSON.stringify(realtimeInput);
          logger.debug('Prepared audio message for Gemini', {
            messageLength: messageToSend.length,
            audioDataLength: message.audio.length,
            mimeType: 'audio/pcm;rate=16000',
          });
        }

        // Handle audio stream end
        if (message.type === 'audioStreamEnd') {
          const endMessage = {
            realtime_input: {
              audio_stream_end: true,
            },
          };
          
          messageToSend = JSON.stringify(endMessage);
          logger.debug('Prepared audio stream end message for Gemini');
        }
        
        // Send immediately if Gemini is ready, otherwise queue it
        if (messageToSend) {
          if (geminiWs && geminiWs.readyState === WebSocket.OPEN) {
            geminiWs.send(messageToSend);
            logger.debug('Message sent to Gemini successfully');
          } else {
            // Queue message for later
            messageQueue.push(messageToSend);
            logger.debug('Queued message for Gemini (not ready yet)', {
              queueSize: messageQueue.length,
              geminiReadyState: geminiWs?.readyState,
            });
            // Try to process queue in case Gemini just became ready
            processMessageQueue();
          }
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
  detectProtocol,
};

