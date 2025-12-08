'use client';

import React from 'react';
import VoiceDemoDrawer from '../../VoiceDemoDrawer';
import { buildBuyWowAgentContext, buywowDemoData } from './demoData';

interface BuyWowVoiceDemoDrawerProps {
  open: boolean;
  onClose: () => void;
  fullScreen?: boolean;
}

export default function BuyWowVoiceDemoDrawer({ open, onClose, fullScreen = false }: BuyWowVoiceDemoDrawerProps) {
  const { agent_persona } = buywowDemoData;
  
  return (
    <VoiceDemoDrawer
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      title="BuyWOW Voice Demo"
      agentProps={{
        buildContext: buildBuyWowAgentContext,
        initialPrompt: `You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them find the perfect beauty, skincare, haircare, or wellness products.`,
      }}
    />
  );
}

