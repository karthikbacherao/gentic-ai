import { describe, expect, it } from 'vitest';
import { loadDefaultAgentsRegistry, loadDefaultModelsRegistry, loadDefaultSkillsRegistry } from '../registry';
import { hydrateWmDispatchAgentPayload, tryHydrateWmDispatchEnvelopeWithPackagedRegistries } from './hydrate-agent-dispatch';

describe('hydrateWmDispatchAgentPayload', () => {
  it('hydrates askable.email_drafter with skills and preset', () => {
    const agents = loadDefaultAgentsRegistry();
    const skills = loadDefaultSkillsRegistry();
    const models = loadDefaultModelsRegistry();
    if (!agents.ok || !skills.ok || !models.ok) throw new Error('registry load failed');

    const h = hydrateWmDispatchAgentPayload(
      {
        agentId: 'askable.email_drafter',
        task: { instructions: 'Draft a short follow-up.' },
        stepConfig: { modelTaskKey: 'draft_email' },
      },
      { agents: agents.value, skills: skills.value, models: models.value },
    );
    expect('error' in h).toBe(false);
    if ('error' in h) return;
    expect(h.agent.agentId).toBe('askable.email_drafter');
    expect(h.skills.some((s) => s.skillId === 'askable.email_tone')).toBe(true);
    expect(h.preset?.modelId).toBe('gemini-3.1-pro-preview');
  });

  it('returns error for unknown agent', () => {
    const agents = loadDefaultAgentsRegistry();
    const skills = loadDefaultSkillsRegistry();
    const models = loadDefaultModelsRegistry();
    if (!agents.ok || !skills.ok || !models.ok) throw new Error('registry load failed');

    const h = hydrateWmDispatchAgentPayload(
      { agentId: 'nope.unknown', task: { instructions: 'x' } },
      { agents: agents.value, skills: skills.value, models: models.value },
    );
    expect('error' in h).toBe(true);
  });

  it('tryHydrateWmDispatchEnvelopeWithPackagedRegistries hydrates a minimal envelope', () => {
    const r = tryHydrateWmDispatchEnvelopeWithPackagedRegistries({
      tenantId: 't1',
      instanceId: 'i1',
      workflowInstanceId: 'i1',
      definitionKey: 'demo',
      definitionVersion: 'v1',
      stepId: 's1',
      stepOrder: 0,
      stepKind: 'sequential',
      taskId: 'i1:s1',
      executorAgentId: 'gentic:wm:step-executor:v1',
      workflowClass: 'TENANT',
      knowledgeSourceScope: { tenantId: 't1' },
      policySnapshotRefs: ['wm:policy:empty:v1'],
      agentId: 'askable.generic',
      task: { instructions: 'Run.' },
    });
    expect('ok' in r && r.ok).toBe(true);
  });

  it('tryHydrate skips without agent fields', () => {
    const r = tryHydrateWmDispatchEnvelopeWithPackagedRegistries({
      tenantId: 't1',
      instanceId: 'i1',
      workflowInstanceId: 'i1',
      definitionKey: 'demo',
      definitionVersion: 'v1',
      stepId: 's1',
      stepOrder: 0,
      stepKind: 'sequential',
      taskId: 'i1:s1',
      executorAgentId: 'gentic:wm:step-executor:v1',
      workflowClass: 'TENANT',
      knowledgeSourceScope: { tenantId: 't1' },
      policySnapshotRefs: ['wm:policy:empty:v1'],
    });
    expect(r).toEqual({ skipped: true });
  });
});
