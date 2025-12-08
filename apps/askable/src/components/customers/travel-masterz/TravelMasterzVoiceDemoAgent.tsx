"use client";
import React from 'react';
import { AskableVoiceDemoAgent } from '../../DemoAgent';
import { buildTravelMasterzAgentContext, travelMasterzDemoData } from './demoData';

export default function TravelMasterzVoiceDemoAgent({ hideTitle = false }: { hideTitle?: boolean }) {
  const { agent_persona } = travelMasterzDemoData;
  
  return (
    <AskableVoiceDemoAgent
      hideTitle={hideTitle}
      buildContext={buildTravelMasterzAgentContext}
      agentTitle="Travel Masterz Voice Demo"
      initialPrompt={`You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them plan their perfect customized holiday.`}
    />
  );
}

