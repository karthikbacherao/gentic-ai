// @ts-nocheck
"use client";
import * as React from 'react';

export interface AIAgentContextType {
  selectedPage: string;
  agentId?: string;
  setSelectedPage?: (page: string) => void;
  setAgentId?: (id: string) => void;
}

export const AIAgentContext = React.createContext<AIAgentContextType>({
  selectedPage: 'overview',
  agentId: undefined,
});

export const useAIAgentContext = () => {
  const context = React.useContext(AIAgentContext);
  if (!context) {
    throw new Error('useAIAgentContext must be used within a AIAgentContext.Provider');
  }
  return context;
};
