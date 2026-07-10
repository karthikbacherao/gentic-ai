'use client';

import * as React from 'react';
import { AskableWSMultiWidget } from '@/widget/askable-ws-multi';

const MOCK_WS_URL =
  'ws://e2e-mock.local/ws?sessionId=e2e-ws-multi-session&protocol=website&sampleRate=16000';
const MOCK_SESSION_ID = 'e2e-ws-multi-session';

type WsMultiE2EHarnessClientProps = {
  layout?: 'panel' | 'chat';
  interactionMode?: 'text' | 'voice';
  mockTransport?: boolean;
  seedWorkflow?: boolean;
  enableLiveVideo?: boolean;
};

export function WsMultiE2EHarnessClient({
  layout = 'panel',
  interactionMode = 'text',
  mockTransport = false,
  seedWorkflow = false,
  enableLiveVideo = false,
}: WsMultiE2EHarnessClientProps) {
  return (
    <div data-testid="ws-multi-e2e-harness">
      <AskableWSMultiWidget
        siteId="e2e-multimodal-agent"
        layout={layout}
        defaultInteractionMode={interactionMode}
        wsUrl={MOCK_WS_URL}
        sessionId={MOCK_SESSION_ID}
        fingerprint="e2e-fingerprint"
        enableAttachments
        enableWorkflowStatus
        enableLiveVideo={enableLiveVideo}
        e2eMockTransport={mockTransport}
        e2eSeedWorkflowStatus={
          seedWorkflow
            ? {
                workflowId: 'wf_e2e_123',
                status: 'running',
                message: 'Running step 1',
                progress: 0.4,
              }
            : undefined
        }
      />
    </div>
  );
}
