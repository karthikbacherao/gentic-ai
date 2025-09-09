import React, { createContext, useContext, useState, ReactNode } from 'react';

export type Sizing = 'compact' | 'dense' | 'standard';

interface SizingContextType {
  sizing: Sizing;
  setSizing: (sizing: Sizing) => void;
}

const SizingContext = createContext<SizingContextType | undefined>(undefined);

export function SizingProvider({ children, initialSizing = 'standard' }: { children: ReactNode; initialSizing?: Sizing }) {
  const [sizing, setSizing] = useState<Sizing>(initialSizing);
  return (
    <SizingContext.Provider value={{ sizing, setSizing }}>
      {children}
    </SizingContext.Provider>
  );
}

export function useSizing(): SizingContextType {
  const context = useContext(SizingContext);
  if (!context) {
    throw new Error('useSizing must be used within a SizingProvider');
  }
  return context;
} 