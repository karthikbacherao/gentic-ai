"use client";
import React from 'react';
import { AskableVoiceDemoAgent } from '../../DemoAgent';
import { buildRealEstateAgentContext, realEstateDemoData } from './demoData';

export default function RealEstateVoiceDemoAgent({ hideTitle = false }: { hideTitle?: boolean }) {
  const { agent_persona } = realEstateDemoData;
  
  return (
    <AskableVoiceDemoAgent
      hideTitle={hideTitle}
      buildContext={buildRealEstateAgentContext}
      agentTitle="Urban Living Realty Voice Demo"
      initialPrompt={`You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them find their perfect home or answer questions about properties.`}
    />
  );
}

