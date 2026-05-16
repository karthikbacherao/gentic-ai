import type { AgentDefinition } from '../registry/agents/schemas';
import type { AgentsRegistry } from '../registry/agents/load-agents';
import { loadDefaultAgentsRegistry, loadDefaultModelsRegistry, loadDefaultSkillsRegistry } from '../registry';
import type { RegistryLoadError } from '../registry/types';
import type { ModelPresetSpec } from '../registry/models/schemas';
import type { ModelsRegistry } from '../registry/models/load-models';
import type { SkillDefinition } from '../registry/skills/schemas';
import type { SkillsRegistry } from '../registry/skills/load-skills';
import { workflowDispatchPayloadSchema, type WorkflowDispatchPayload } from './redis-dispatch-stream';

export type HydratedAgentDispatch = {
  agentId: string;
  agent: AgentDefinition;
  skills: SkillDefinition[];
  modelTaskKey: string;
  presetId: string | undefined;
  preset: ModelPresetSpec | undefined;
};

function pickModelTaskKey(agent: AgentDefinition, stepConfig?: Record<string, unknown>): string {
  const hint = typeof stepConfig?.modelTaskKey === 'string' ? stepConfig.modelTaskKey : undefined;
  if (hint && agent.modelByTask[hint]) return hint;
  if (agent.modelByTask.default) return 'default';
  const keys = Object.keys(agent.modelByTask);
  return keys[0] ?? 'default';
}

/**
 * Resolves **D1.2** **`agentId`** dispatch fields using packaged registries (skills + model preset for the step).
 * Callers keep **WM / Redis** state elsewhere; this is pure catalog hydration for **agent-runtime** / workers.
 */
export function hydrateWmDispatchAgentPayload(
  dispatch: Pick<WorkflowDispatchPayload, 'agentId' | 'task' | 'stepConfig'>,
  registries: { agents: AgentsRegistry; skills: SkillsRegistry; models: ModelsRegistry },
): HydratedAgentDispatch | { error: string } {
  if (!dispatch.agentId?.trim() || !dispatch.task) {
    return { error: 'missing_agent_dispatch_fields' };
  }
  const agentId = dispatch.agentId.trim();
  const agent = registries.agents.get(agentId);
  if (!agent) {
    return { error: `unknown_agent:${agentId}` };
  }
  const skills: SkillDefinition[] = [];
  for (const sid of agent.skillIds) {
    const s = registries.skills.get(sid);
    if (s) skills.push(s);
  }
  const modelTaskKey = pickModelTaskKey(agent, dispatch.stepConfig);
  const presetId = registries.models.resolvePresetIdForTask(modelTaskKey, agent.modelByTask[modelTaskKey]);
  const preset = presetId ? registries.models.getPreset(presetId) : undefined;
  return {
    agentId,
    agent,
    skills,
    modelTaskKey,
    presetId,
    preset,
  };
}

/**
 * Validates a **B5.3** dispatch-shaped object and, when **`agentId`** + **`task`** are present,
 * hydrates against **packaged** registries (same YAML as the workflow compiler tools).
 */
export function tryHydrateWmDispatchEnvelopeWithPackagedRegistries(
  payload: unknown,
): { ok: true; hydrated: HydratedAgentDispatch } | { skipped: true } | { error: string } {
  const parsed = workflowDispatchPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: `invalid_dispatch:${parsed.error.message}` };
  }
  const p = parsed.data;
  if (!p.agentId || !p.task) {
    return { skipped: true };
  }
  const agents = loadDefaultAgentsRegistry();
  const skills = loadDefaultSkillsRegistry();
  const models = loadDefaultModelsRegistry();
  const formatErrors = (errors: RegistryLoadError[]) =>
    errors.map((e: RegistryLoadError) => e.message).join('; ');
  if (agents.ok === false) return { error: formatErrors(agents.errors) };
  if (skills.ok === false) return { error: formatErrors(skills.errors) };
  if (models.ok === false) return { error: formatErrors(models.errors) };
  const hydrated = hydrateWmDispatchAgentPayload(p, {
    agents: agents.value,
    skills: skills.value,
    models: models.value,
  });
  if ('error' in hydrated) {
    return { error: hydrated.error };
  }
  return { ok: true, hydrated };
}
