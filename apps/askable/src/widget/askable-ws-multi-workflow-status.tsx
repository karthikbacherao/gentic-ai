/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import * as React from 'react';
import type { WsMultiWorkflowStatus } from '@repo/lib/hooks/useAskableWsMulti';

type AskableWsMultiWorkflowStatusProps = {
  workflows: WsMultiWorkflowStatus[];
  enabled?: boolean;
};

function statusClass(status: string): string {
  const normalized = status.toLowerCase();
  if (normalized.includes('complete') || normalized === 'success') {
    return 'workflow-status workflow-status--success';
  }
  if (normalized.includes('fail') || normalized === 'error') {
    return 'workflow-status workflow-status--failed';
  }
  if (normalized.includes('await') || normalized.includes('hitl')) {
    return 'workflow-status workflow-status--pending';
  }
  return 'workflow-status workflow-status--running';
}

export function AskableWsMultiWorkflowStatusPanel({
  workflows,
  enabled = true,
}: AskableWsMultiWorkflowStatusProps) {
  if (!enabled || workflows.length === 0) {
    return null;
  }

  return (
    <div className="workflow-strip" aria-label="Workflow status" data-testid="awm-workflow-strip">
      {workflows.map((workflow) => (
        <div key={workflow.workflowId} style={{ marginBottom: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <strong className="workflow-id">{workflow.workflowId.slice(0, 12)}…</strong>
            <span className={statusClass(workflow.status)}>{workflow.status}</span>
          </div>
          {workflow.message ? <div className="workflow-message">{workflow.message}</div> : null}
          {typeof workflow.progress === 'number' ? (
            <div className="workflow-message">
              Progress: {Math.round(workflow.progress * 100)}%
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
