/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module gentic/wm/validate-workflow-dependencies
 *
 * P1X-4c–d (Wave 2): save-time validation of integration connections and knowledge
 * collections referenced by compiled workflow steps before tenant register.
 */

import {
  INTEGRATION_CALENDAR_AGENT_ID,
  INTEGRATION_CRM_AGENT_ID,
  INTEGRATION_EMAIL_AGENT_ID,
  INTEGRATION_TELEPHONY_AGENT_ID,
  isPackagedIntegrationAgentId,
} from './integration-agent-ids';
import { getOrderedStepsFromGraph } from './graph-nav';

export type WorkflowDependencyIssueLevel = 'error' | 'warning';

export type WorkflowDependencyIssue = {
  level: WorkflowDependencyIssueLevel;
  stepId?: string;
  code: string;
  message: string;
};

export type WorkflowDependencyConnection = {
  id: string;
  vendor: string;
  status: string;
  hasProfile: boolean;
};

export type WorkflowDependencyCollection = {
  id: string;
  key: string;
  sourceDocumentCount: number;
  sourceChunkCount: number;
};

export type WorkflowDependencyContext = {
  connections: WorkflowDependencyConnection[];
  collections: WorkflowDependencyCollection[];
};

const CRM_VENDORS = new Set(['hubspot', 'salesforce', 'leadsquared', 'zoho']);
const EMAIL_VENDORS = new Set(['sendgrid', 'resend', 'smtp']);
const CALENDAR_VENDORS = new Set(['google', 'calendly', 'cal_com']);
const TELEPHONY_VENDORS = new Set(['askable']);

const INTEGRATION_AGENT_VENDORS: Record<string, Set<string>> = {
  [INTEGRATION_CRM_AGENT_ID]: CRM_VENDORS,
  [INTEGRATION_EMAIL_AGENT_ID]: EMAIL_VENDORS,
  [INTEGRATION_CALENDAR_AGENT_ID]: CALENDAR_VENDORS,
  [INTEGRATION_TELEPHONY_AGENT_ID]: TELEPHONY_VENDORS,
};

const INTEGRATION_AGENT_LABELS: Record<string, string> = {
  [INTEGRATION_CRM_AGENT_ID]: 'CRM',
  [INTEGRATION_EMAIL_AGENT_ID]: 'Email',
  [INTEGRATION_CALENDAR_AGENT_ID]: 'Calendar',
  [INTEGRATION_TELEPHONY_AGENT_ID]: 'Telephony',
};

function readConnectionId(stepConfig: unknown): string | null {
  if (!stepConfig || typeof stepConfig !== 'object') return null;
  const raw = (stepConfig as Record<string, unknown>).connectionId;
  return typeof raw === 'string' && raw.trim() ? raw.trim() : null;
}

function activeConnectionsForVendors(
  connections: WorkflowDependencyConnection[],
  vendors: Set<string>,
): WorkflowDependencyConnection[] {
  return connections.filter(
    (c) => c.status === 'ACTIVE' && vendors.has(c.vendor) && c.hasProfile,
  );
}

function resolveCollection(
  collections: WorkflowDependencyCollection[],
  ref: string,
): WorkflowDependencyCollection | undefined {
  const trimmed = ref.trim();
  return collections.find((c) => c.id === trimmed || c.key === trimmed);
}

/**
 * Validates integration connections and knowledge collections required by compiled workflow steps (P1X-4c–d).
 */
export function validateWorkflowDependencies(
  graph: unknown,
  ctx: WorkflowDependencyContext,
): WorkflowDependencyIssue[] {
  const steps = getOrderedStepsFromGraph(graph);
  if (!steps) {
    return [
      {
        level: 'error',
        code: 'invalid_graph',
        message: 'Compiled workflow graph is missing or invalid.',
      },
    ];
  }

  const issues: WorkflowDependencyIssue[] = [];

  for (const step of steps) {
    const stepLabel = step.title?.trim() || step.stepId;

    if (step.agentId && isPackagedIntegrationAgentId(step.agentId)) {
      const vendors = INTEGRATION_AGENT_VENDORS[step.agentId];
      const category = INTEGRATION_AGENT_LABELS[step.agentId] ?? 'Integration';
      const eligible = activeConnectionsForVendors(ctx.connections, vendors);
      const connectionId = readConnectionId(step.stepConfig);

      if (connectionId) {
        const match = ctx.connections.find((c) => c.id === connectionId);
        if (!match) {
          issues.push({
            level: 'error',
            stepId: step.stepId,
            code: 'connection_not_found',
            message: `Step "${stepLabel}" references unknown connectionId "${connectionId}".`,
          });
        } else if (match.status !== 'ACTIVE') {
          issues.push({
            level: 'error',
            stepId: step.stepId,
            code: 'connection_inactive',
            message: `Step "${stepLabel}" uses inactive connection "${connectionId}".`,
          });
        } else if (!vendors.has(match.vendor)) {
          issues.push({
            level: 'error',
            stepId: step.stepId,
            code: 'connection_category_mismatch',
            message: `Step "${stepLabel}" requires a ${category} connection; "${match.vendor}" does not match.`,
          });
        } else if (!match.hasProfile) {
          issues.push({
            level: 'error',
            stepId: step.stepId,
            code: 'connection_missing_profile',
            message: `Step "${stepLabel}" connection "${connectionId}" has no saved integration profile.`,
          });
        }
      } else if (eligible.length === 0) {
        issues.push({
          level: 'error',
          stepId: step.stepId,
          code: 'integration_connection_required',
          message: `Step "${stepLabel}" requires an active ${category} integration connection with a saved profile.`,
        });
      } else if (eligible.length > 1) {
        issues.push({
          level: 'error',
          stepId: step.stepId,
          code: 'connection_id_ambiguous',
          message: `Step "${stepLabel}" has ${eligible.length} eligible ${category} connections; set stepConfig.connectionId.`,
        });
      }
    }

    const allowed = step.knowledgeScope?.allowedCollections ?? [];
    for (const ref of allowed) {
      const collection = resolveCollection(ctx.collections, ref);
      if (!collection) {
        issues.push({
          level: 'error',
          stepId: step.stepId,
          code: 'knowledge_collection_missing',
          message: `Step "${stepLabel}" references unknown knowledge collection "${ref}".`,
        });
        continue;
      }
      if (collection.sourceDocumentCount === 0 && collection.sourceChunkCount === 0) {
        issues.push({
          level: 'error',
          stepId: step.stepId,
          code: 'knowledge_collection_empty',
          message: `Step "${stepLabel}" requires indexed content in collection "${collection.key}" but none is published yet.`,
        });
      }
    }
  }

  return issues;
}

export function hasWorkflowDependencyErrors(issues: WorkflowDependencyIssue[]): boolean {
  return issues.some((i) => i.level === 'error');
}
