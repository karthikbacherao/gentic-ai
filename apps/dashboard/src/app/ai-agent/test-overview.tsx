// Simple test component to verify data fetching works
import React from 'react';
import { db } from '@/lib/db';

export default async function TestOverview() {
  try {
    // Test the data fetching using the working pattern
    const agents = await db.select().from('wa-agents').all();
    const knowledgeSources = await db.select().from('wa-knowledge-sources').all();
    const workflows = await db.select().from('wa-workflows').all();
    
    return (
      <div style={{ padding: '20px' }}>
        <h1>Overview Data Test</h1>
        
        <h2>Agents: {agents.length}</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
          {agents.slice(0, 4).map((agent: any) => (
            <div key={agent.id} style={{ border: '1px solid #ccc', padding: '15px', borderRadius: '8px' }}>
              <h3>{agent.name}</h3>
              <p>{agent.description}</p>
              <small style={{ color: 'blue' }}>Type: {agent.type}</small>
            </div>
          ))}
        </div>
        
        <h2>Knowledge Sources: {knowledgeSources.length}</h2>
        <h2>Workflows: {workflows.length}</h2>
        
        <pre style={{ background: '#f5f5f5', padding: '15px', borderRadius: '8px', overflow: 'auto' }}>
          {JSON.stringify({ agents: agents.length, knowledgeSources: knowledgeSources.length, workflows: workflows.length }, null, 2)}
        </pre>
      </div>
    );
  } catch (error) {
    console.error('Error in test overview:', error);
    return (
      <div style={{ padding: '20px' }}>
        <h1>Overview Data Test</h1>
        <p style={{ color: 'red' }}>
          Error loading data: {error instanceof Error ? error.message : 'Unknown error'}
        </p>
        <pre style={{ background: '#f5f5f5', padding: '15px', borderRadius: '8px', overflow: 'auto' }}>
          {error instanceof Error ? error.stack : 'No stack trace available'}
        </pre>
      </div>
    );
  }
}
