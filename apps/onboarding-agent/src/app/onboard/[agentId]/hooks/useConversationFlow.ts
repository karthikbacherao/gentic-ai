'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useOnboardingVoice } from './useOnboardingVoice';
import { OnboardingToolCall } from './useLocalGeminiLive';

interface Question {
  id: string;
  order: number;
  question: string;
  type: string;
  isRequired: boolean;
  placeholder?: string;
  helpText?: string;
  options?: Array<{ label: string; value: string }>;
  displayConfig: {
    title: string;
    subtitle: string;
    visual: string;
  };
  slotName: string;
  slotType: string;
}

interface AgentConfig {
  id: string;
  name: string;
  description: string;
  type: string;
  status: string;
  configuration: {
    personality: string;
    tone: string;
    language: string;
    voiceEnabled: boolean;
    videoEnabled: boolean;
  };
  avatarUrl: string | null;
  videoUrl: string | null;
  brandColors: {
    primary: string;
    secondary: string;
    accent: string;
  };
  introductionContent: {
    title: string;
    subtitle: string;
    content: string;
  };
  questions: Question[];
}

interface PanelState {
  type: string;
  title: string;
  subtitle?: string;
  visual?: string;
  options?: Array<{ label: string; value: string }>;
  placeholder?: string;
  helpText?: string;
  required?: boolean;
  value?: string;
  snippet?: string;
  linkUrl?: string;
}

export function useConversationFlow(agentConfig: AgentConfig) {
  const [currentStep, setCurrentStep] = useState(0);
  const [collectedData, setCollectedData] = useState<Record<string, any>>({});
  const [panelState, setPanelState] = useState<PanelState>({
    type: 'welcome',
    title: agentConfig.introductionContent.title,
    subtitle: agentConfig.introductionContent.subtitle,
  });
  const [sessionId] = useState(() => `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
  const [agentResponse, setAgentResponse] = useState<string>('');
  const processedStepsRef = useRef<Set<number>>(new Set());
  
  const totalSteps = agentConfig.questions.length;
  const currentQuestion = currentStep < totalSteps ? agentConfig.questions[currentStep] : null;

  // Always keep currentStep within [0, totalSteps]
  useEffect(() => {
    if (currentStep > totalSteps) {
      console.warn('[useConversationFlow] Clamping currentStep down to totalSteps', { currentStep, totalSteps });
      setCurrentStep(totalSteps);
    }
    if (currentStep < 0) {
      setCurrentStep(0);
    }
  }, [currentStep, totalSteps]);

  // Update panel state
  const updatePanelState = useCallback((newState: Partial<PanelState>) => {
    setPanelState(prev => ({ ...prev, ...newState }));
  }, []);

  const advanceStepOnce = useCallback(() => {
    // Prevent multiple timers for the same step
    if (processedStepsRef.current.has(currentStep)) return;
    processedStepsRef.current.add(currentStep);
    setTimeout(() => {
      setCurrentStep(prev => {
        if (prev >= totalSteps) {
          console.log('[useConversationFlow] Already at or beyond last step, clamping to totalSteps:', { prev, totalSteps });
          return totalSteps;
        }
        const nextStep = Math.min(prev + 1, totalSteps);
        console.log('[useConversationFlow] Moving to next step (advanceStepOnce):', { prev, nextStep, totalSteps });
        return nextStep;
      });
    }, 2000);
  }, [currentStep, totalSteps]);

  // Handle tool calls from Google Live SDK
  const handleToolCall = useCallback((toolCall: OnboardingToolCall) => {
    console.log('[useConversationFlow] Tool call received:', toolCall);
    
    if (toolCall.name === 'update_panel') {
      const { type, title, subtitle, options, placeholder, value, content, source } = toolCall.parameters;
      
      switch (type) {
        case 'options':
          updatePanelState({
            type: 'options',
            title: title || 'Choose an option',
            subtitle: subtitle,
            options: (options || []).map(opt => ({ label: opt, value: opt })),
          });
          break;
        case 'text_input':
          updatePanelState({
            type: 'text_input',
            title: title || 'Enter your response',
            subtitle: subtitle,
            placeholder: placeholder || 'Type your answer here...',
          });
          break;
        case 'confirmation':
          updatePanelState({
            type: 'confirmation',
            title: title || 'Got it!',
            value: value || '',
          });
          break;
        case 'rag_snippet':
          updatePanelState({
            type: 'rag_snippet',
            title: title || 'Information',
            snippet: content || '',
            linkUrl: source || '',
          });
          break;
      }
    }
    if (toolCall.name === 'post_step_data') {
      const { slotName, slotType, input, stepIndex } = toolCall.parameters as any;
      if (typeof input === 'string' && slotName) {
        setCollectedData(prev => ({ ...prev, [slotName]: input }));
        console.log('[useConversationFlow] post_step_data:', { slotName, slotType, input, stepIndex });
      }
    }
    if (toolCall.name === 'advance_step') {
      const { stepIndex } = toolCall.parameters as any;
      if (typeof stepIndex === 'number') {
        const clamped = Math.max(0, Math.min(stepIndex, totalSteps));
        console.log('[useConversationFlow] advance_step to index:', { requested: stepIndex, clamped });
        setCurrentStep(clamped);
        processedStepsRef.current.add(clamped);
      } else {
        advanceStepOnce();
      }
    }
  }, [updatePanelState, advanceStepOnce, totalSteps]);

  // Google Live SDK integration
  const {
    isConnected,
    isListening,
    isSpeaking,
    handleVoiceToggle,
    handleUserInput: handleVoiceInput,
    sendMessage,
    error: voiceError,
  } = useOnboardingVoice({
    agentId: agentConfig.id,
    tenantId: 'onboarding-agent', // Default tenant for onboarding agents
    onUserInput: (input: string) => {
      // Handle voice input from Google Live SDK
      processUserInput(input);
    },
    onAgentResponse: (response: string) => {
      setAgentResponse(response);
    },
    onError: (error: string) => {
      console.error('[useConversationFlow] Voice error:', error);
    },
    onToolCall: handleToolCall,
  });

  // Process user input (from text or voice)
  const processUserInput = useCallback((rawInput: string) => {
    if (!currentQuestion) return;

    const input = (rawInput ?? '').trim();
    if (!input) return;

    console.log('[useConversationFlow] Processing input:', { input, currentStep, totalSteps });

    // Store the collected data
    setCollectedData(prev => ({
      ...prev,
      [currentQuestion.slotName]: input,
    }));

    // Show confirmation
    /*
    updatePanelState({
      type: 'confirmation',
      title: 'Got it!',
      value: input,
    });
    */
    // Do not advance here; await explicit advance_step tool call from the agent
  }, [currentQuestion, currentStep, totalSteps, updatePanelState]);

  // Handle user input (from text input)
  const handleUserInput = useCallback((input: string) => {
    processUserInput(input);
  }, [processUserInput]);

  // Initialize conversation
  useEffect(() => {
    if (currentStep === 0) {
      // Set initial agent response
      setAgentResponse(agentConfig.introductionContent.content);
      
      console.log('[useConversationFlow] Checking connection status:', { isConnected, currentStep });
      
      if (isConnected) {
        // Start with introduction using Google Live SDK
        const timer = setTimeout(() => {
          console.log('[useConversationFlow] Starting onboarding conversation via Google Live SDK');
          // Send initial context to the AI
          const initialMessage = `You're an onboarding agent. Start by welcoming the user with this message: 
          Welcome to ${agentConfig.name}! ${agentConfig.introductionContent.content}

And help me collect the following information from the user:
Number or steps: ${agentConfig.questions.length}
${agentConfig.questions.map((q, i) => `${i + 1}. ${q.question}`).join('\n')}

Start by greeting the user and asking the first question. Use the update_panel tool to show the appropriate UI.

For every step, always do the following in order:
1) Call post_step_data with { slotName, slotType, input, stepIndex }
2) Call update_panel with type "confirmation" to reflect the user's answer
3) Call advance_step to move to the next step (or provide stepIndex explicitly if needed)
Only ask one question at a time and wait for the user's response before advancing.`;
          
          // Important: send to agent without treating it as user input
          sendMessage(initialMessage);
        }, 1000);
        return () => clearTimeout(timer);
      } else {
        console.log('[useConversationFlow] Google Live SDK not connected, showing text-only introduction');
      }
    }
  }, [currentStep, agentConfig, isConnected, handleVoiceInput]);

  // Monitor connection status changes and trigger conversation when connected
  useEffect(() => {
    if (isConnected && currentStep === 0) {
      console.log('[useConversationFlow] Connection established, triggering conversation');
      // Small delay to ensure everything is ready
      const timer = setTimeout(() => {
        const initialMessage = `You're an onboarding agent. Start by welcoming the user with this message.
        Welcome to ${agentConfig.name}! ${agentConfig.introductionContent.content}

And help me collect the following information from the user:
${agentConfig.questions.map((q, i) => `${i + 1}. ${q.question}`).join('\n')}

Start by greeting the user and asking the first question. Use the update_panel tool to show the appropriate UI.

For every step, always do the following in order:
1) Call post_step_data with { slotName, slotType, input, stepIndex }
2) Call update_panel with type "confirmation" to reflect the user's answer
3) Call advance_step to move to the next step (or provide stepIndex explicitly if needed)
Only ask one question at a time and wait for the user's response before advancing.`;
        
        // Important: send to agent without treating it as user input
        sendMessage(initialMessage);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isConnected, currentStep, agentConfig, handleVoiceInput]);

  // Handle question changes
  useEffect(() => {
    if (currentQuestion) {
      // Set agent response to the question
      setAgentResponse(currentQuestion.question);
      
      if (isConnected) {
        // Speak the question using Google Live SDK
        const timer = setTimeout(() => {
          console.log('[useConversationFlow] Speaking question via Google Live SDK:', currentQuestion.question);
          // Important: send to agent without treating it as user input
          const guidance = `Remember: After receiving the user's response for this step, you must:
1) Call post_step_data with { slotName: "${currentQuestion.slotName}", slotType: "${currentQuestion.slotType}", input: <user_input>, stepIndex: ${currentStep} }
2) Call update_panel with type "confirmation" and value <user_input>
3) Call advance_step to proceed`;
          sendMessage(`${currentQuestion.question}\n\n${guidance}`);
        }, 500);
        return () => clearTimeout(timer);
      } else {
        console.log('[useConversationFlow] Google Live SDK not connected, showing text-only question');
      }
    }
  }, [currentQuestion, isConnected, handleVoiceInput, sendMessage]);

  return {
    currentStep,
    totalSteps,
    currentQuestion,
    collectedData,
    panelState,
    isListening,
    isSpeaking,
    isConnected,
    sessionId,
    agentResponse,
    handleUserInput,
    handleVoiceToggle,
    updatePanelState,
    voiceError,
  };
}
