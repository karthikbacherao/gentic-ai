'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocalGeminiLive } from './useLocalGeminiLive';
import { useLocalGeminiVoice } from './useLocalGeminiVoice';

interface OnboardingVoiceOptions {
  agentId: string;
  tenantId?: string;
  onUserInput: (input: string) => void;
  onAgentResponse: (response: string) => void;
  onError: (error: string) => void;
  onToolCall?: (toolCall: any) => void;
}

export function useOnboardingVoice({
  agentId,
  tenantId,
  onUserInput,
  onAgentResponse,
  onError,
  onToolCall,
}: OnboardingVoiceOptions) {
  const [isConnected, setIsConnected] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentResponse, setCurrentResponse] = useState<string>('');
  
  // Local Google Live SDK hooks with tool calls support
  const { 
    status, 
    responseText, 
    error, 
    connect, 
    disconnect, 
    sendText, 
    sendRealtimeMedia, 
    sendAudioStreamEnd 
  } = useLocalGeminiLive(
    'gemini-2.0-flash-live-001',
    onToolCall, // Pass tool call handler
    onUserInput,
    onAgentResponse,
    onError,
    (connected) => {
      console.log('[useOnboardingVoice] Connection change callback:', connected);
      setIsConnected(connected);
    }
  );
  
  const { 
    isRecording, 
    start: startVoiceRecording, 
    stop: stopVoiceRecording, 
    status: voiceStatus, 
    error: voiceError 
  } = useLocalGeminiVoice({ 
    onChunk: (blob) => sendRealtimeMedia(blob) 
  });

  // Connect to Google Live SDK on mount
  useEffect(() => {
    console.log('[useOnboardingVoice] Attempting to connect to Google Live SDK...');
    connect();
    
    return () => {
      console.log('[useOnboardingVoice] Disconnecting from Google Live SDK...');
      disconnect();
    };
  }, []); // Remove dependencies to prevent reconnection loops

  // Handle connection status
  useEffect(() => {
    const nowConnected = status === 'open';
    console.log('[useOnboardingVoice] Status change detected:', { 
      status, 
      nowConnected, 
      currentIsConnected: isConnected 
    });
    
    if (isConnected !== nowConnected) {
      console.log('[useOnboardingVoice] Updating connection status:', { 
        from: isConnected, 
        to: nowConnected 
      });
      setIsConnected(nowConnected);
    }
  }, [status, isConnected]);

  // Handle response text from agent
  useEffect(() => {
    if (responseText && responseText.length > 0) {
      setCurrentResponse(responseText);
      onAgentResponse(responseText);
    }
  }, [responseText, onAgentResponse]);

  // Handle errors
  useEffect(() => {
    if (error) {
      onError(error);
    }
  }, [error, onError]);

  useEffect(() => {
    if (voiceError) {
      onError(voiceError);
    }
  }, [voiceError, onError]);

  // Handle voice recording state
  useEffect(() => {
    setIsListening(isRecording);
  }, [isRecording]);

  // Auto-stop recording after timeout
  useEffect(() => {
    if (isRecording) {
      const timeout = setTimeout(() => {
        console.debug('[useOnboardingVoice] Auto-sending audioStreamEnd after timeout');
        sendAudioStreamEnd();
      }, 3000); // 3 second timeout for onboarding
      return () => clearTimeout(timeout);
    }
  }, [isRecording, sendAudioStreamEnd]);

  // Handle voice toggle
  const handleVoiceToggle = useCallback(() => {
    console.debug('[useOnboardingVoice] Voice toggle clicked', { 
      isRecording, 
      voiceStatus, 
      liveStatus: status, 
      agentId,
      isConnected
    });
    
    if (!isConnected) {
      console.warn('[useOnboardingVoice] Cannot toggle voice - not connected to Google Live SDK');
      onError('Voice service not connected. Please wait for connection or check your API key.');
      return;
    }
    
    if (isRecording) {
      console.debug('[useOnboardingVoice] Stopping voice recording');
      stopVoiceRecording();
      sendAudioStreamEnd();
    } else {
      console.debug('[useOnboardingVoice] Starting voice recording');
      startVoiceRecording();
    }
  }, [isRecording, startVoiceRecording, stopVoiceRecording, sendAudioStreamEnd, voiceStatus, status, agentId, isConnected, onError]);

  // Send text message
  const sendMessage = useCallback(async (text: string) => {
    if (!isConnected) {
      console.warn('[useOnboardingVoice] Cannot send message - not connected to Google Live SDK');
      onError('Not connected to voice service');
      return;
    }
    
    try {
      await sendText(text);
    } catch (error) {
      console.error('[useOnboardingVoice] Failed to send message:', error);
      onError('Failed to send message');
    }
  }, [isConnected, sendText, onError]);

  // Handle user input (from text or voice)
  const handleUserInput = useCallback((input: string) => {
    onUserInput(input);
    // Also send to the voice system for context
    sendMessage(input);
  }, [onUserInput, sendMessage]);

  // Simulate agent speaking (for visual feedback)
  useEffect(() => {
    if (responseText && responseText.length > 0) {
      setIsSpeaking(true);
      // Simulate speaking duration based on text length
      const duration = Math.max(2000, responseText.length * 50);
      const timer = setTimeout(() => {
        setIsSpeaking(false);
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [responseText]);

  return {
    // Connection state
    isConnected,
    status,
    
    // Voice state
    isListening,
    isSpeaking,
    voiceStatus,
    
    // Response state
    currentResponse,
    
    // Actions
    handleVoiceToggle,
    handleUserInput,
    sendMessage,
    
    // Error state
    error: error || voiceError,
  };
}
