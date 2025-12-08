'use client';

import React from 'react';
import VoiceDemoDrawer from '../../VoiceDemoDrawer';
import { buildMuthootFinCorpOneAgentContext, muthootFinCorpOneDemoData } from './demoData';

interface MuthootFinCorpOneVoiceDemoDrawerProps {
  open: boolean;
  onClose: () => void;
  fullScreen?: boolean;
}

export default function MuthootFinCorpOneVoiceDemoDrawer({ open, onClose, fullScreen = false }: MuthootFinCorpOneVoiceDemoDrawerProps) {
  const { agent_persona } = muthootFinCorpOneDemoData;
  
  return (
    <VoiceDemoDrawer
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      title="Muthoot FinCorp ONE Voice Demo"
      agentProps={{
        buildContext: buildMuthootFinCorpOneAgentContext,
        initialPrompt: `You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them with their financial needs.`,
      }}
    />
  );
}

