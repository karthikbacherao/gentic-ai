/**
 * Shared Gemini WebSocket Connection Logic
 * 
 * This module handles the connection to Google Gemini API,
 * which is shared between website and Exotel protocols.
 */

import WebSocket from 'ws';
import { createLogger } from '@/lib/utils/logger';
import { SessionInfo } from './types';
import { StartSensitivity, EndSensitivity } from '@google/genai';

const logger = createLogger('gemini-connection');

export interface GeminiConnectionCallbacks {
  onAudioReceived: (audioData: string, mimeType: string) => void;
  onTextReceived?: (text: string) => void;
  onUserInput?: (text: string) => void; // User speech transcription
  onInterrupted?: () => void;
  onError?: (error: Error) => void;
  onClose?: () => void;
}

export interface GeminiConnection {
  sendAudio: (audioData: string, sampleRate: number) => void;
  sendText: (text: string) => void;
  sendAudioStreamEnd: () => void;
  close: () => void;
  isReady: () => boolean;
}

/**
 * Create and manage Gemini WebSocket connection
 */
export function createGeminiConnection(
  session: SessionInfo,
  callbacks: GeminiConnectionCallbacks
): GeminiConnection {
  const geminiWsUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(session.apiKey)}`;
  
  logger.debug('Connecting to Gemini WebSocket:', {
    url: geminiWsUrl.replace(session.apiKey, '***REDACTED***'),
    model: session.model,
  });

  let geminiWs: WebSocket | null = null;
  let setupSent = false;
  let initialMessageSent = false;
  const messageQueue: string[] = [];

  // Helper to process queued messages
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
    logger.debug('🔗 [Gemini] Creating WebSocket connection', {
      url: geminiWsUrl.replace(session.apiKey, '***REDACTED***'),
      model: session.model,
      timestamp: new Date().toISOString(),
    });
    logger.info('🔗 [Gemini] Creating WebSocket connection', {
      url: geminiWsUrl.replace(session.apiKey, '***REDACTED***'),
      model: session.model,
      timestamp: new Date().toISOString(),
    });
    
    geminiWs = new WebSocket(geminiWsUrl);

    geminiWs.on('open', () => {
      logger.info('✅ [Gemini] WebSocket connection opened', {
        status: 'GEMINI_CONNECTED',
        readyState: geminiWs?.readyState,
        timestamp: new Date().toISOString(),
      });
      logger.info('✅ [Gemini] WebSocket connection opened', {
        status: 'GEMINI_CONNECTED',
        readyState: geminiWs?.readyState,
        timestamp: new Date().toISOString(),
      });
      
      // Send setup message
      const setupMessage = {
        setup: {
          model: session.model,
          generation_config: {
            // Include both AUDIO and TEXT so we can track conversation transcripts
            // TEXT is needed for conversation summary generation
            response_modalities: ['AUDIO', 'TEXT'],
            speech_config: {
              voice_config: {
                prebuilt_voice_config: { voice_name: 'Puck' }
              }
            },
          },
          // Enable input audio transcription to get user speech transcripts
          // Transcription settings go here, at the same level as generation_config
          // Place this at the root of the 'setup' object
          input_audio_transcription: {},
          output_audio_transcription: {},
          /*realtimeInputConfig: {
            automaticActivityDetection: {
              disabled: false, // default
              startOfSpeechSensitivity: StartSensitivity.START_SENSITIVITY_HIGH as any,
              endOfSpeechSensitivity: EndSensitivity.END_SENSITIVITY_HIGH as any,
              prefixPaddingMs: 20,
              silenceDurationMs: 200,
            }
          },*/
          /*realtime_input_config: {
            automatic_activity_detection: {
              // Lower threshold = more sensitive to short utterances like "yes" or "no"
              start_threshold: 0.3, // More sensitive start detection
              end_threshold: 0.5    // Controls how quickly it stops listening
            }
          },*/
          system_instruction: {
            parts: [{ text: session.systemPrompt }]
          }
        }
      };

      const setupJson = JSON.stringify(setupMessage);
      geminiWs!.send(setupJson);
      setupSent = true;
      logger.debug('📤 [Gemini] Setup message sent', {
        status: 'SETUP_SENT',
        messageLength: setupJson.length,
        model: setupMessage.setup.model,
        hasSystemPrompt: !!setupMessage.setup.system_instruction?.parts?.[0]?.text,
        systemPromptLength: setupMessage.setup.system_instruction?.parts?.[0]?.text?.length || 0,
        timestamp: new Date().toISOString(),
      });
      logger.info('📤 [Gemini] Setup message sent', {
        status: 'SETUP_SENT',
        messageLength: setupJson.length,
        model: setupMessage.setup.model,
        hasSystemPrompt: !!setupMessage.setup.system_instruction?.parts?.[0]?.text,
        systemPromptLength: setupMessage.setup.system_instruction?.parts?.[0]?.text?.length || 0,
        timestamp: new Date().toISOString(),
      });
    });

    geminiWs.on('message', (data: WebSocket.Data) => {
      try {
        const rawData = data.toString();
        logger.debug('📥 [Gemini] Message received', {
          dataLength: rawData.length,
          dataPreview: rawData.substring(0, 200),
          timestamp: new Date().toISOString(),
        });
        logger.debug('📥 [Gemini] Message received', {
          dataLength: rawData.length,
          dataPreview: rawData.substring(0, 200),
          timestamp: new Date().toISOString(),
        });
        
        const message = JSON.parse(rawData);
        
        // Send initial message after setup is confirmed (first message from Gemini)
        if (setupSent && !initialMessageSent && geminiWs && geminiWs.readyState === WebSocket.OPEN) {
          initialMessageSent = true;
          logger.debug('💬 [Gemini] Sending initial conversation message', {
            status: 'SENDING_INITIAL_MESSAGE',
            setupConfirmed: setupSent,
          });
          logger.info('💬 [Gemini] Sending initial conversation message', {
            status: 'SENDING_INITIAL_MESSAGE',
            setupConfirmed: setupSent,
          });
          
          const initialMessage = {
            realtime_input: {
              text: "You're now connected with the user. Start by introducing yourself."
            }
          };
          
          const initialJson = JSON.stringify(initialMessage);
          geminiWs.send(initialJson);
          logger.debug('✅ [Gemini] Initial conversation message sent', {
            status: 'INITIAL_MESSAGE_SENT',
            message: initialMessage.realtime_input.text,
            queuedMessages: messageQueue.length,
          });
          logger.info('✅ [Gemini] Initial conversation message sent', {
            status: 'INITIAL_MESSAGE_SENT',
            message: initialMessage.realtime_input.text,
            queuedMessages: messageQueue.length,
          });
          
          // Process queued messages after initial message
          if (messageQueue.length > 0) {
            logger.debug('📤 [Gemini] Processing queued messages', {
              queueSize: messageQueue.length,
            });
          }
          processMessageQueue();
        }
        
        // Handle both camelCase (v1beta) and snake_case (v1alpha) formats
        const serverContent = (message as any).serverContent || (message as any).server_content;
        const modelTurn = serverContent?.modelTurn || serverContent?.model_turn;
        const parts = modelTurn?.parts;
        const interrupted = serverContent?.interrupted;
        
        // Handle user input transcription (user speech)
        const inputTranscription = serverContent?.inputTranscription || serverContent?.input_transcription;
        if (inputTranscription?.text && callbacks.onUserInput) {
          const userText = inputTranscription.text;
          logger.debug('💬 [Gemini] User input transcription received', {
            textLength: userText.length,
            text: userText.substring(0, 100), // Preview first 100 chars
          });
          callbacks.onUserInput(userText);
        }
        
        logger.debug('🔍 [Gemini] Parsing message structure', {
          hasServerContent: !!serverContent,
          hasModelTurn: !!modelTurn,
          partsCount: parts?.length || 0,
          isPartsArray: Array.isArray(parts),
          hasInputTranscription: !!inputTranscription,
          hasOnAudioReceived: !!callbacks.onAudioReceived,
          hasOnTextReceived: !!callbacks.onTextReceived,
          hasOnUserInput: !!callbacks.onUserInput,
        });
        
        // Handle audio responses
        if (parts && Array.isArray(parts)) {
          logger.debug('📦 [Gemini] Processing parts array', {
            partsCount: parts.length,
            hasOnAudioReceived: !!callbacks.onAudioReceived,
            hasOnTextReceived: !!callbacks.onTextReceived,
          });
          logger.debug('📦 [Gemini] Processing parts array', {
            partsCount: parts.length,
            hasOnAudioReceived: !!callbacks.onAudioReceived,
            hasOnTextReceived: !!callbacks.onTextReceived,
          });
          
          for (const part of parts) {
            const inlineData = (part as any).inlineData || (part as any).inline_data;
            const text = (part as any).text;
            
            logger.debug('🔍 [Gemini] Checking part', {
              hasInlineData: !!inlineData,
              hasInlineDataData: !!inlineData?.data,
              hasText: !!text,
              inlineDataKeys: inlineData ? Object.keys(inlineData) : [],
              mimeType: inlineData?.mimeType || inlineData?.mime_type,
              dataLength: inlineData?.data?.length || 0,
            });
            logger.debug('🔍 [Gemini] Checking part', {
              hasInlineData: !!inlineData,
              hasInlineDataData: !!inlineData?.data,
              hasText: !!text,
              inlineDataKeys: inlineData ? Object.keys(inlineData) : [],
              mimeType: inlineData?.mimeType || inlineData?.mime_type,
              dataLength: inlineData?.data?.length || 0,
            });
            
            if (inlineData?.data) {
              // Get callback function name/identity for debugging
              const callbackName = callbacks.onAudioReceived?.name || 'anonymous';
              const callbackString = callbacks.onAudioReceived?.toString().substring(0, 200) || 'no-callback';
              
              logger.debug('🎵 [Gemini] Calling onAudioReceived callback', {
                dataLength: inlineData.data.length,
                mimeType: inlineData.mimeType || inlineData.mime_type || 'audio/pcm',
                hasCallback: !!callbacks.onAudioReceived,
                callbackType: typeof callbacks.onAudioReceived,
                callbackName,
                callbackPreview: callbackString,
              });
              logger.info('🎵 [Gemini] Calling onAudioReceived callback', {
                dataLength: inlineData.data.length,
                mimeType: inlineData.mimeType || inlineData.mime_type || 'audio/pcm',
              });
              
              try {
                process.stdout.write(`[gemini-connection] 📞 About to call callback - dataLength: ${inlineData.data.length}\n`);
                callbacks.onAudioReceived(
                  inlineData.data,
                  inlineData.mimeType || inlineData.mime_type || 'audio/pcm'
                );
                process.stdout.write(`[gemini-connection] ✅ Callback returned successfully\n`);
                logger.debug('✅ [Gemini] onAudioReceived callback completed successfully');
              } catch (callbackError) {
                process.stdout.write(`[gemini-connection] ❌ Callback threw error: ${callbackError instanceof Error ? callbackError.message : String(callbackError)}\n`);
                logger.error('❌ [Gemini] Error calling onAudioReceived callback:', callbackError);
                logger.error('❌ [Gemini] Error calling onAudioReceived callback', {
                  error: callbackError instanceof Error ? callbackError.message : String(callbackError),
                  stack: callbackError instanceof Error ? callbackError.stack : undefined,
                });
              }
            }
            
            if (text && callbacks.onTextReceived) {
              callbacks.onTextReceived(text);
            }
          }
        } else {
          logger.debug('📭 [Gemini] No parts array or parts is not an array', {
            hasParts: !!parts,
            partsType: typeof parts,
            isArray: Array.isArray(parts),
            hasServerContent: !!serverContent,
            hasModelTurn: !!modelTurn,
          });
          logger.debug('📭 [Gemini] No parts array or parts is not an array', {
            hasParts: !!parts,
            partsType: typeof parts,
            isArray: Array.isArray(parts),
          });
        }

        // Handle interruption
        if (interrupted && callbacks.onInterrupted) {
          callbacks.onInterrupted();
        }
      } catch (error) {
        logger.error('Error parsing Gemini message:', error);
      }
    });

    geminiWs.on('error', (error) => {
      logger.error('❌ [Gemini] WebSocket error', {
        status: 'GEMINI_ERROR',
        error: (error as Error).message,
        errorName: (error as Error).name,
        errorType: error.constructor.name,
        timestamp: new Date().toISOString(),
      });
      if (callbacks.onError) {
        callbacks.onError(error as Error);
      }
    });

    geminiWs.on('close', (code, reason) => {
      logger.info('🔌 [Gemini] WebSocket closed', {
        status: 'GEMINI_CLOSED',
        code,
        reason: reason?.toString() || 'No reason',
        timestamp: new Date().toISOString(),
      });
      if (callbacks.onClose) {
        callbacks.onClose();
      }
    });

  } catch (error) {
    logger.error('Error creating Gemini connection:', error);
    if (callbacks.onError) {
      callbacks.onError(error as Error);
    }
  }

  // Return connection interface
  return {
    sendAudio: (audioData: string, sampleRate: number = 16000) => {
      const realtimeInput = {
        realtime_input: {
          media_chunks: [
            {
              mime_type: `audio/pcm;rate=${sampleRate}`,
              data: audioData,
            },
          ],
        },
      };
      
      const inputJson = JSON.stringify(realtimeInput);
      
      if (geminiWs && geminiWs.readyState === WebSocket.OPEN) {
        geminiWs.send(inputJson);
        logger.debug('Audio sent to Gemini');
      } else {
        messageQueue.push(inputJson);
        logger.debug('Queued audio message for Gemini', {
          queueSize: messageQueue.length,
        });
        processMessageQueue();
      }
    },

    sendText: (text: string) => {
      const textInput = {
        realtime_input: {
          text: text,
        },
      };
      
      const inputJson = JSON.stringify(textInput);
      
      if (geminiWs && geminiWs.readyState === WebSocket.OPEN) {
        geminiWs.send(inputJson);
        logger.debug('Text sent to Gemini');
      } else {
        messageQueue.push(inputJson);
        processMessageQueue();
      }
    },

    sendAudioStreamEnd: () => {
      const endMessage = {
        realtime_input: {
          audio_stream_end: true,
        },
      };
      
      const inputJson = JSON.stringify(endMessage);
      
      if (geminiWs && geminiWs.readyState === WebSocket.OPEN) {
        geminiWs.send(inputJson);
        logger.debug('Audio stream end sent to Gemini');
      } else {
        messageQueue.push(inputJson);
        processMessageQueue();
      }
    },

    close: () => {
      if (geminiWs) {
        geminiWs.close();
      }
    },

    isReady: () => {
      return geminiWs !== null && geminiWs.readyState === WebSocket.OPEN;
    },
  };
}

