'use client';

import { useCallback, useEffect, useState } from 'react';

interface OnboardingVoiceOptions {
  agentId: string;
  tenantId?: string;
  onUserInput: (input: string) => void;
  onAgentResponse: (response: string) => void;
  onError: (error: string) => void;
}

export function useOnboardingVoice({
  agentId,
  tenantId,
  onUserInput,
  onAgentResponse,
  onError,
}: OnboardingVoiceOptions) {
  const [isConnected, setIsConnected] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentResponse, setCurrentResponse] = useState<string>('');
  
  // Simulate connection status
  useEffect(() => {
    // Simulate connection attempt
    const timer = setTimeout(() => {
      setIsConnected(false); // Set to false to indicate no voice service
      console.warn('[useOnboardingVoice] Voice service not available - using text-only mode');
    }, 1000);
    
    return () => clearTimeout(timer);
  }, []);

  // Handle user input (from text input)
  const handleUserInput = useCallback((input: string) => {
    onUserInput(input);
  }, [onUserInput]);

  // Handle voice toggle (disabled for now)
  const handleVoiceToggle = useCallback(() => {
    console.log('[useOnboardingVoice] Voice toggle clicked - voice service not available');
    onError('Voice service not available. Please use text input.');
  }, [onError]);

  // Send message (simulate)
  const sendMessage = useCallback(async (text: string) => {
    if (!isConnected) {
      onError('Not connected to voice service');
      return;
    }
    
    try {
      // Simulate sending message
      console.log('[useOnboardingVoice] Sending message:', text);
    } catch (error) {
      onError('Failed to send message');
    }
  }, [isConnected, onError]);

  return {
    // Connection state
    isConnected,
    status: 'closed' as const,
    
    // Voice state
    isListening,
    isSpeaking,
    voiceStatus: 'idle' as const,
    
    // Response state
    currentResponse,
    
    // Actions
    handleVoiceToggle,
    handleUserInput,
    sendMessage,
    
    // Error state
    error: null,
  };
}
