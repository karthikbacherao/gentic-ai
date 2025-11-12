"use client";
import React from 'react';
import { AskableVoiceDemoAgent } from '../../DemoAgent';
import { buildBFSIAgentContext, bfsiDemoData } from './demoData';

export default function BFSIVoiceDemoAgent({ hideTitle = false }: { hideTitle?: boolean }) {
  const { agent_persona } = bfsiDemoData;
  
  return (
    <AskableVoiceDemoAgent
      hideTitle={hideTitle}
      buildContext={buildBFSIAgentContext}
      agentTitle="Nexus Financial Solutions Voice Demo"
      initialPrompt={`You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them with their banking, insurance, or wealth management needs.`}
    />
  );
}

