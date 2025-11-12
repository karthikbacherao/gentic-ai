"use client";
import React from 'react';
import { AskableVoiceDemoAgent } from '../../DemoAgent';
import { buildTravelAgentContext, travelDemoData } from './demoData';

export default function TravelVoiceDemoAgent({ hideTitle = false }: { hideTitle?: boolean }) {
  const { agent_persona } = travelDemoData;
  
  return (
    <AskableVoiceDemoAgent
      hideTitle={hideTitle}
      buildContext={buildTravelAgentContext}
      agentTitle="The Aurora Hotel Group Voice Demo"
      initialPrompt={`You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them with their travel plans or hotel inquiries.`}
    />
  );
}

