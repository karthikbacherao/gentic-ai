// @ts-nocheck
"use client";
import * as React from 'react';

export interface WebsiteAgentContextType {
  selectedPage: string;
  agentId?: string;
  setSelectedPage?: (page: string) => void;
  setAgentId?: (id: string) => void;
}

export const WebsiteAgentContext = React.createContext<WebsiteAgentContextType>({
  selectedPage: 'overview',
  agentId: undefined,
});

export const useWebsiteAgentContext = () => {
  const context = React.useContext(WebsiteAgentContext);
  if (!context) {
    throw new Error('useWebsiteAgentContext must be used within a WebsiteAgentContext.Provider');
  }
  return context;
}; 