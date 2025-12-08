'use client';

import React from 'react';
import VoiceDemoDrawer from '../../VoiceDemoDrawer';
import { buildTravelMasterzAgentContext, travelMasterzDemoData } from './demoData';

interface TravelMasterzVoiceDemoDrawerProps {
  open: boolean;
  onClose: () => void;
  fullScreen?: boolean;
}

export default function TravelMasterzVoiceDemoDrawer({ open, onClose, fullScreen = false }: TravelMasterzVoiceDemoDrawerProps) {
  const { agent_persona } = travelMasterzDemoData;
  
  return (
    <VoiceDemoDrawer
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      title="Travel Masterz Voice Demo"
      agentProps={{
        buildContext: buildTravelMasterzAgentContext,
        initialPrompt: `You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them plan their perfect customized holiday.`,
      }}
    />
  );
}

