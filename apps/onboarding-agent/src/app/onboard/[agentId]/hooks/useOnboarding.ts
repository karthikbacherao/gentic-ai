"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGeminiLive, type OnboardingToolCall } from './useGeminiLive';
import { useGeminiVoice } from './useGeminiVoice';

export type OnboardingPanelState = {
  type: 'welcome' | 'options' | 'text_input' | 'confirmation' | 'rag_snippet' | 'done';
  title: string;
  subtitle?: string;
  options?: Array<{ label: string; value: string }>;
  placeholder?: string;
  value?: string;
  snippet?: string;
  linkUrl?: string;
};

export type OnboardingConfig = {
  agentId: string;
  tenantId?: string;
  name: string;
  introTitle: string;
  introSubtitle?: string;
  introContent: string;
  steps: Array<{
    id: string;
    question: string;
    slotName: string;
    slotType: string;
    type: 'options' | 'text_input';
    options?: string[];
    placeholder?: string;
  }>; 
};

export function useOnboarding(config: OnboardingConfig) {
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [collected, setCollected] = useState<Record<string, string>>({});
  const [panel, setPanel] = useState<OnboardingPanelState>({
    type: 'welcome',
    title: config.introTitle,
    subtitle: config.introSubtitle,
  });
  const [agentResponse, setAgentResponse] = useState<string>('');
  const processedStepsRef = useRef<Set<number>>(new Set());

  const totalSteps = config.steps.length;
  const current = currentStep < totalSteps ? config.steps[currentStep] : null;

  const handleToolCall = useCallback((toolCall: OnboardingToolCall) => {
    console.debug('[useOnboarding] Tool call', toolCall);
    if (toolCall.name === 'update_panel') {
      const { type, title, subtitle, options, placeholder, value, content, source } = toolCall.parameters as any;
      if (type === 'options') {
        setPanel({ type: 'options', title: title || 'Choose an option', subtitle, options: (options || []).map((o: string) => ({ label: o, value: o })) });
      } else if (type === 'text_input') {
        setPanel({ type: 'text_input', title: title || 'Enter your response', subtitle, placeholder: placeholder || 'Type here...' });
      } else if (type === 'confirmation') {
        setPanel({ type: 'confirmation', title: title || 'Got it!', value: value || '' });
      } else if (type === 'rag_snippet') {
        setPanel({ type: 'rag_snippet', title: title || 'Information', snippet: content || '', linkUrl: source || '' });
      }
    }
    if (toolCall.name === 'post_step_data') {
      const { slotName, input } = toolCall.parameters as any;
      if (slotName && typeof input === 'string') {
        setCollected(prev => ({ ...prev, [slotName]: input }));
      }
    }
    if (toolCall.name === 'advance_step') {
      const { stepIndex } = toolCall.parameters as any;
      if (typeof stepIndex === 'number') {
        const clamped = Math.max(0, Math.min(stepIndex, totalSteps));
        processedStepsRef.current.add(clamped);
        setCurrentStep(clamped);
      } else {
        if (processedStepsRef.current.has(currentStep)) return;
        processedStepsRef.current.add(currentStep);
        setTimeout(() => {
          setCurrentStep(prev => Math.min(prev + 1, totalSteps));
        }, 400);
      }
    }
  }, [currentStep, totalSteps]);

  // Keep a stable function identity for live hook while always invoking latest handler
  const toolCallHandlerRef = useRef(handleToolCall);
  useEffect(() => {
    toolCallHandlerRef.current = handleToolCall;
  }, [handleToolCall]);
  const stableToolCall = useCallback((tc: OnboardingToolCall) => {
    toolCallHandlerRef.current(tc);
  }, []);

  const onLiveUserInput = useCallback((input: string) => {
    console.debug('[useOnboarding] User input', input);
  }, []);

  const onLiveAgentResponse = useCallback((resp: string) => {
    setAgentResponse(resp);
  }, []);

  const onLiveError = useCallback((err: string) => {
    console.error('[useOnboarding] Live error', err);
  }, []);

  const onConnectionChange = useCallback((connected: boolean) => {
    console.debug('[useOnboarding] Connected?', connected);
  }, []);

  const { status, responseText, error, connect, disconnect, sendText, sendRealtimeMedia, sendAudioStreamEnd } = useGeminiLive(
    'gemini-2.0-flash-live-001',
    stableToolCall,
    onLiveUserInput,
    onLiveAgentResponse,
    onLiveError,
    onConnectionChange
  );

  const { isRecording, start: startVoice, stop: stopVoice, toggle: toggleVoice, status: voiceStatus, error: voiceError } = useGeminiVoice({ onChunk: (blob) => sendRealtimeMedia(blob) });

  useEffect(() => {
    connect();
    return () => { disconnect(); };
  }, [connect, disconnect]);

  // If live session is not open, ensure voice recording is stopped to avoid sending to a closed socket
  useEffect(() => {
    if (status !== 'open' && isRecording) {
      console.warn('[useOnboarding] Live not open, stopping voice to prevent sends to closed socket', { status });
      try { stopVoice(); } catch (_) {}
    }
  }, [status, isRecording, stopVoice]);

  useEffect(() => {
    if (status === 'open' && currentStep === 0) {
      const initial = `You're an onboarding assistant for ${config.name}.
Use tool calls to manage the UI. Start by greeting the user and asking the first question. After each user response:
1) post_step_data { slotName, slotType, input, stepIndex }
2) update_panel { type: "confirmation", value: <input> }
3) advance_step {}
Questions:\n${config.steps.map((s, i) => `${i + 1}. ${s.question}`).join('\n')}`;
      setTimeout(() => { sendText(initial); }, 300);
    }
  }, [status, currentStep, config, sendText]);

  useEffect(() => {
    if (current) {
      setAgentResponse(current.question);
      if (status === 'open') {
        const guidance = `For this step, remember to call tools in order:
1) post_step_data { slotName: "${current.slotName}", slotType: "${current.slotType}", input: <user_input>, stepIndex: ${currentStep} }
2) update_panel { type: "confirmation", value: <user_input> }
3) advance_step {}`;
        setTimeout(() => { sendText(`${current.question}\n\n${guidance}`); }, 200);
      }
      if (current.type === 'options') {
        setPanel({ type: 'options', title: current.question, options: (current.options || []).map(o => ({ label: o, value: o })) });
      } else if (current.type === 'text_input') {
        setPanel({ type: 'text_input', title: current.question, placeholder: current.placeholder || 'Type here...' });
      }
    } else if (currentStep >= totalSteps) {
      setPanel({ type: 'done', title: 'All set!', subtitle: 'Thanks for completing onboarding.' });
      if (status === 'open') setTimeout(() => { sendText('We are done. Say goodbye politely.'); }, 100);
    }
  }, [current, currentStep, totalSteps, status, sendText]);

  const handleUserInput = useCallback((input: string) => {
    if (!current) return;
    setCollected(prev => ({ ...prev, [current.slotName]: (input || '').trim() }));
    // Also send as text so the agent hears it in context
    sendText(input);
  }, [current, sendText]);

  const stateForAgent = useMemo(() => ({
    currentStep,
    totalSteps,
    collected,
    panel,
  }), [currentStep, totalSteps, collected, panel]);

  // Expose a helper for the UI to tell the agent about state changes explicitly if needed
  const notifyAgentOfState = useCallback(() => {
    const payload = `STATE UPDATE:\n${JSON.stringify(stateForAgent)}`;
    console.debug('[useOnboarding] Notifying agent of state', stateForAgent);
    sendText(payload);
  }, [stateForAgent, sendText]);

  return {
    // conversation state
    currentStep,
    totalSteps,
    current,
    collected,
    panel,
    agentResponse,

    // live
    liveStatus: status,
    liveError: error,
    responseText,
    sendText,
    sendRealtimeMedia,
    sendAudioStreamEnd,
    reconnectLive: connect,
    disconnectLive: disconnect,

    // voice
    isRecording,
    startVoice,
    stopVoice,
    toggleVoice,
    voiceStatus,
    voiceError,

    // actions
    handleUserInput,
    notifyAgentOfState,
  };
}


