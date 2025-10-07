'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

// Type declarations for Web Speech API
declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}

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
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [sessionId] = useState(() => `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
  
  const recognitionRef = useRef<any>(null);
  const synthesisRef = useRef<SpeechSynthesisUtterance | null>(null);

  const totalSteps = agentConfig.questions.length;
  const currentQuestion = currentStep < totalSteps ? agentConfig.questions[currentStep] : null;

  // Initialize speech recognition
  useEffect(() => {
    if (typeof window !== 'undefined' && 'webkitSpeechRecognition' in window) {
      const SpeechRecognition = window.webkitSpeechRecognition || (window as any).SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        handleUserInput(transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = () => {
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, []);

  // Speak text using Web Speech API
  const speakText = useCallback((text: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      // Cancel any ongoing speech
      window.speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 0.8;
      
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      
      window.speechSynthesis.speak(utterance);
      synthesisRef.current = utterance;
    }
  }, []);

  // Update panel state
  const updatePanelState = useCallback((newState: Partial<PanelState>) => {
    setPanelState(prev => ({ ...prev, ...newState }));
  }, []);

  // Handle user input
  const handleUserInput = useCallback((input: string) => {
    if (!currentQuestion) return;

    // Store the collected data
    setCollectedData(prev => ({
      ...prev,
      [currentQuestion.slotName]: input,
    }));

    // Show confirmation
    updatePanelState({
      type: 'confirmation',
      title: 'Got it!',
      value: input,
    });

    // Speak confirmation
    speakText(`I've noted that as ${input}. Moving to the next question.`);

    // Move to next step after a delay
    setTimeout(() => {
      setCurrentStep(prev => prev + 1);
    }, 2000);
  }, [currentQuestion, speakText, updatePanelState]);

  // Handle voice toggle
  const handleVoiceToggle = useCallback(() => {
    if (!recognitionRef.current) return;

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  }, [isListening]);

  // Initialize conversation
  useEffect(() => {
    if (currentStep === 0) {
      // Start with introduction
      setTimeout(() => {
        speakText(agentConfig.introductionContent.content);
      }, 1000);
    }
  }, [currentStep, agentConfig.introductionContent.content, speakText]);

  // Handle question changes
  useEffect(() => {
    if (currentQuestion) {
      // Speak the question
      setTimeout(() => {
        speakText(currentQuestion.question);
      }, 500);
    }
  }, [currentQuestion, speakText]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return {
    currentStep,
    totalSteps,
    currentQuestion,
    collectedData,
    panelState,
    isListening,
    isSpeaking,
    sessionId,
    handleUserInput,
    handleVoiceToggle,
    updatePanelState,
  };
}
