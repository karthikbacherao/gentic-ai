import { describe, expect, it } from 'vitest';

import { loadDefaultAgentsRegistry, loadDefaultSkillsRegistry } from '../registry';
import {
  INTEGRATION_CRM_AGENT_ID,
  PACKAGED_INTEGRATION_AGENT_IDS,
} from './integration-agent-ids';
import {
  agentUsesIntegrationTools,
  buildIntegrationToolDeclarations,
  resolveWmIntegrationToolContext,
} from './integration-tools';
import { hydrateWmDispatchAgentPayload } from './hydrate-agent-dispatch';
import { loadDefaultModelsRegistry } from '../registry/models/load-models';

describe('integration-tools (H29/H34)', () => {
  it('loads packaged integration agents and tool skills', () => {
    const agents = loadDefaultAgentsRegistry();
    const skills = loadDefaultSkillsRegistry();
    expect(agents.ok).toBe(true);
    expect(skills.ok).toBe(true);
    if (agents.ok && skills.ok) {
      for (const id of PACKAGED_INTEGRATION_AGENT_IDS) {
        expect(agents.value.get(id)?.agentId).toBe(id);
      }
      expect(skills.value.get(`tool.crm.read_contacts`)?.tool?.toolId).toBe(
        `crm.contacts.read`,
      );
    }
  });

  it('buildIntegrationToolDeclarations merges skill tools for CRM agent', () => {
    const agents = loadDefaultAgentsRegistry();
    const skills = loadDefaultSkillsRegistry();
    const models = loadDefaultModelsRegistry();
    if (!agents.ok || !skills.ok || !models.ok) {
      throw new Error(`registry load failed`);
    }
    const hydrated = hydrateWmDispatchAgentPayload(
      {
        agentId: INTEGRATION_CRM_AGENT_ID,
        task: { instructions: `Read 5 contacts` },
      },
      {
        agents: agents.value,
        skills: skills.value,
        models: models.value,
      },
    );
    if (`error` in hydrated) {
      throw new Error(hydrated.error);
    }
    expect(agentUsesIntegrationTools(hydrated)).toBe(true);
    const tools = buildIntegrationToolDeclarations(hydrated);
    expect(tools.map((t) => t.name).sort()).toEqual(
      [`crm.contacts.read`, `crm.contacts.update`].sort(),
    );
  });

  it('resolveWmIntegrationToolContext prefers stepConfig connectionId', () => {
    const ctx = resolveWmIntegrationToolContext({
      tenantId: `ten-1`,
      instanceId: `inst-1`,
      stepId: `read_crm`,
      stepConfig: { connectionId: `conn-a` },
      inputPayloadJson: { connectionId: `conn-b` },
    });
    expect(ctx.connectionId).toBe(`conn-a`);
    expect(ctx.wmInstanceId).toBe(`inst-1`);
  });
});
