'use client';

import React from 'react';
import VoiceDemoDrawer from '../../VoiceDemoDrawer';
import { buildTravelAgentContext, travelDemoData } from './demoData';

interface TravelVoiceDemoDrawerProps {
  open: boolean;
  onClose: () => void;
  fullScreen?: boolean;
}

export default function TravelVoiceDemoDrawer({ open, onClose, fullScreen = false }: TravelVoiceDemoDrawerProps) {
  const { agent_persona } = travelDemoData;
  
  return (
    <VoiceDemoDrawer
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      title="The Aurora Hotel Group Voice Demo"
      agentProps={{
        buildContext: buildTravelAgentContext,
        initialPrompt: `You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them with their travel plans or hotel inquiries.`,
      }}
    />
  );
}

