/**
 * Phase 1 integration tool declarations for WM agents (H29 / H28).
 * `toolId` matches `@repo/integrations` SkillsRegistry `toolName`.
 */

import type { AgentToolDeclaration } from '../registry/agents/schemas';
import type { HydratedAgentDispatch } from './hydrate-agent-dispatch';

/** Maps packaged skill `tool.toolId` → LLM function declaration. */
export const PHASE1_INTEGRATION_TOOL_BY_ID: Record<string, AgentToolDeclaration> = {
  'crm.contacts.read': {
    name: `crm.contacts.read`,
    description:
      `Read CRM contacts for the tenant integration connection (paginated). Requires connectionId when multiple CRM connections exist.`,
    parameters: {
      type: `object`,
      properties: {
        connectionId: { type: `string`, description: `IntegrationConnection id` },
        limit: { type: `number`, description: `Max contacts (1–500)` },
        cursor: { type: `string`, description: `Pagination cursor from prior read` },
      },
      required: [`connectionId`],
    },
  },
  'crm.contacts.update': {
    name: `crm.contacts.update`,
    description:
      `Update allowlisted fields on one CRM contact. Use canonical field keys from the profile writeAllowlist.`,
    parameters: {
      type: `object`,
      properties: {
        connectionId: { type: `string` },
        externalId: { type: `string`, description: `Vendor contact id` },
        fields: {
          type: `object`,
          description: `Canonical field map, e.g. callSummary, callNotes`,
          additionalProperties: true,
        },
      },
      required: [`connectionId`, `externalId`, `fields`],
    },
  },
  'crm.update_contact': {
    name: `crm.update_contact`,
    description: `Alias for crm.contacts.update (legacy tool id).`,
    parameters: {
      type: `object`,
      properties: {
        connectionId: { type: `string` },
        externalId: { type: `string` },
        fields: { type: `object`, additionalProperties: true },
      },
      required: [`connectionId`, `externalId`, `fields`],
    },
  },
  'email.send': {
    name: `email.send`,
    description: `Send a transactional email (Phase 1 send-only).`,
    parameters: {
      type: `object`,
      properties: {
        connectionId: { type: `string` },
        to: { type: `array`, items: { type: `string`, format: `email` } },
        subject: { type: `string` },
        bodyText: { type: `string` },
        bodyHtml: { type: `string` },
        idempotencyKey: { type: `string` },
      },
      required: [`connectionId`, `to`, `subject`],
    },
  },
  'calendar.meeting.create': {
    name: `calendar.meeting.create`,
    description: `Create a calendar meeting via the bound provider.`,
    parameters: {
      type: `object`,
      properties: {
        connectionId: { type: `string` },
        title: { type: `string` },
        startAt: { type: `string`, description: `ISO-8601 start` },
        endAt: { type: `string`, description: `ISO-8601 end` },
        attendeeEmails: { type: `array`, items: { type: `string`, format: `email` } },
        timeZone: { type: `string` },
      },
      required: [`connectionId`, `title`, `startAt`, `endAt`],
    },
  },
  'calendar.meeting.cancel': {
    name: `calendar.meeting.cancel`,
    description: `Cancel a scheduled meeting.`,
    parameters: {
      type: `object`,
      properties: {
        connectionId: { type: `string` },
        externalMeetingId: { type: `string` },
        reason: { type: `string` },
      },
      required: [`connectionId`, `externalMeetingId`],
    },
  },
  'phone.call.trigger': {
    name: `phone.call.trigger`,
    description: `Trigger an outbound Askable telephony call.`,
    parameters: {
      type: `object`,
      properties: {
        connectionId: { type: `string` },
        toE164: { type: `string` },
        tenantToken: { type: `string` },
        correlationId: { type: `string` },
      },
      required: [`connectionId`, `toE164`],
    },
  },
  'phone.transcription.accept': {
    name: `phone.transcription.accept`,
    description: `Accept verified call transcription ingress for audit and downstream CRM updates.`,
    parameters: {
      type: `object`,
      properties: {
        connectionId: { type: `string` },
        callId: { type: `string` },
        tenantToken: { type: `string` },
        transcriptSummary: { type: `string` },
        transcriptRef: { type: `string` },
        disposition: { type: `string` },
      },
      required: [`connectionId`, `callId`, `tenantToken`],
    },
  },
};

export type WmIntegrationToolContext = {
  tenantId: string;
  connectionId?: string;
  correlationId?: string;
  wmInstanceId?: string;
  wmStepId?: string;
};

/**
 * Merges agent-declared tools with skill-backed integration tools (deduped by name).
 */
export function buildIntegrationToolDeclarations(
  hydrated: HydratedAgentDispatch,
): AgentToolDeclaration[] {

  const byName = new Map<string, AgentToolDeclaration>();
  for (const decl of hydrated.agent.tools ?? []) {
    if (decl.name?.trim()) {
      byName.set(decl.name.trim(), decl);
    }
  }
  for (const skill of hydrated.skills) {
    const toolId = skill.tool?.toolId?.trim();
    if (!toolId) {
      continue;
    }
    const decl = PHASE1_INTEGRATION_TOOL_BY_ID[toolId];
    if (decl) {
      byName.set(decl.name, decl);
    }
  }
  return [...byName.values()];

}

export function agentUsesIntegrationTools(hydrated: HydratedAgentDispatch): boolean {
  return buildIntegrationToolDeclarations(hydrated).length > 0;
}

export function resolveWmIntegrationToolContext(
  dispatch: {
    tenantId: string;
    instanceId: string;
    stepId: string;
    correlationId?: string;
    stepConfig?: Record<string, unknown>;
    inputPayloadJson?: Record<string, unknown> | null;
  },
): WmIntegrationToolContext {

  const stepConfig = dispatch.stepConfig ?? {};
  const input = dispatch.inputPayloadJson ?? {};
  const connectionId =
    (typeof stepConfig.connectionId === `string` ? stepConfig.connectionId : undefined) ??
    (typeof input.connectionId === `string` ? input.connectionId : undefined);
  return {
    tenantId: dispatch.tenantId,
    connectionId: connectionId?.trim() || undefined,
    correlationId: dispatch.correlationId,
    wmInstanceId: dispatch.instanceId,
    wmStepId: dispatch.stepId,
  };

}
