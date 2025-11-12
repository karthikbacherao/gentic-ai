"use client";
import React from 'react';
import { AskableVoiceDemoAgent } from '../../DemoAgent';
import { buildEcommerceAgentContext, ecommerceDemoData } from './demoData';

export default function EcommerceVoiceDemoAgent({ hideTitle = false }: { hideTitle?: boolean }) {
  const { agent_persona } = ecommerceDemoData;
  
  return (
    <AskableVoiceDemoAgent
      hideTitle={hideTitle}
      buildContext={buildEcommerceAgentContext}
      agentTitle="Urban-Tek Voice Demo"
      initialPrompt={`You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them find gear or answer questions.`}
    />
  );
}
