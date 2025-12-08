"use client";
import React from 'react';
import { AskableVoiceDemoAgent } from '../../DemoAgent';
import { buildFabindiaAgentContext, fabindiaDemoData } from './demoData';

export default function FabindiaVoiceDemoAgent({ hideTitle = false }: { hideTitle?: boolean }) {
  const { agent_persona } = fabindiaDemoData;
  
  return (
    <AskableVoiceDemoAgent
      hideTitle={hideTitle}
      buildContext={buildFabindiaAgentContext}
      agentTitle="Fabindia Voice Demo"
      initialPrompt={`You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them find the perfect fashion, home, or lifestyle products.`}
    />
  );
}

