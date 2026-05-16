import { FunctionCallingMode, GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { loadDefaultAgentsRegistry, loadDefaultModelsRegistry, loadDefaultSkillsRegistry } from '../registry';
import type { AgentsRegistry } from '../registry/agents';
import type { ModelsRegistry } from '../registry/models';
import type { SkillsRegistry } from '../registry/skills';
import {
  DEFAULT_WM_COMPILER_SYSTEM_INSTRUCTION,
  WM_REGISTRY_TOOL_COMPILER_VERSION,
  buildCompiledGraphFromStepsArray,
  buildCompilerUserPrompt,
  extractJsonObject,
  makeEmptyCompiledGraph,
  mergeCompilerWorkflowIo,
  resolveWorkflowInputFormat,
  type CompileDiagnostic,
  type CompiledWorkflowGraph,
  type CompileWorkflowWithLlmParams,
} from './compile-workflow-llm';

const MAX_TOOL_ROUNDS = 24;

const REGISTRY_FUNCTION_DECLARATIONS = [
  {
    name: 'registry_list_agents',
    description: 'List catalog agent ids with short labels from the packaged AgentsRegistry.',
    parameters: { type: SchemaType.OBJECT, properties: {} },
  },
  {
    name: 'registry_get_agent',
    description: 'Load one agent definition by agentId (systemPrompt and tools may be truncated in the response).',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        agentId: { type: SchemaType.STRING, description: 'Catalog agent id, e.g. askable.email_drafter' },
      },
      required: ['agentId'],
    },
  },
  {
    name: 'registry_list_skills',
    description: 'List skill ids from the packaged SkillsRegistry.',
    parameters: { type: SchemaType.OBJECT, properties: {} },
  },
  {
    name: 'registry_get_skill',
    description: 'Load one skill definition by skillId.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        skillId: { type: SchemaType.STRING },
      },
      required: ['skillId'],
    },
  },
  {
    name: 'registry_list_model_presets',
    description: 'List model preset ids from the ModelsRegistry.',
    parameters: { type: SchemaType.OBJECT, properties: {} },
  },
  {
    name: 'registry_get_model_preset',
    description: 'Load one model preset spec by preset id.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        presetId: { type: SchemaType.STRING },
      },
      required: ['presetId'],
    },
  },
];

function runRegistryTool(
  name: string,
  args: Record<string, unknown>,
  reg: { agents: AgentsRegistry; skills: SkillsRegistry; models: ModelsRegistry },
): Record<string, unknown> {
  switch (name) {
    case 'registry_list_agents':
      return {
        agents: reg.agents.list().map((a) => ({
          agentId: a.agentId,
          name: a.name,
          description: a.description,
          suggestedUse: a.suggestedUse,
        })),
      };
    case 'registry_get_agent': {
      const agentId = String(args.agentId ?? '');
      const agent = reg.agents.get(agentId);
      if (!agent) return { error: 'not_found', agentId };
      return {
        agent: {
          agentId: agent.agentId,
          name: agent.name,
          description: agent.description,
          suggestedUse: agent.suggestedUse,
          example: agent.example,
          systemPrompt: agent.systemPrompt.slice(0, 4000),
          modelByTask: agent.modelByTask,
          skillIds: agent.skillIds,
          toolsCount: agent.tools.length,
        },
      };
    }
    case 'registry_list_skills':
      return {
        skills: reg.skills.list().map((s) => ({
          skillId: s.skillId,
          name: s.name,
          description: s.description,
        })),
      };
    case 'registry_get_skill': {
      const skillId = String(args.skillId ?? '');
      const skill = reg.skills.get(skillId);
      if (!skill) return { error: 'not_found', skillId };
      return { skill };
    }
    case 'registry_list_model_presets':
      return { presetIds: reg.models.listPresetIds() };
    case 'registry_get_model_preset': {
      const presetId = String(args.presetId ?? '');
      const preset = reg.models.getPreset(presetId);
      if (!preset) return { error: 'not_found', presetId };
      return { preset };
    }
    default:
      return { error: 'unknown_tool', name };
  }
}

/**
 * **D1.2** — compile using Gemini **function calling** against packaged **Agents / Skills / Models** registries,
 * then a final JSON **`{ steps: [...] }`** payload validated like **`compileWorkflowWithLlm`**.
 */
export async function compileWorkflowWithRegistryToolLoop(
  params: CompileWorkflowWithLlmParams,
): Promise<{ graph: CompiledWorkflowGraph; diagnostics: CompileDiagnostic[] }> {
  const diagnostics: CompileDiagnostic[] = [];
  const resolvedFormat = resolveWorkflowInputFormat(params.source, params.inputFormat);
  const modelId = params.model?.trim() || 'gemini-3-flash-preview';

  const agentsRes = loadDefaultAgentsRegistry();
  const skillsRes = loadDefaultSkillsRegistry();
  const modelsRes = loadDefaultModelsRegistry();
  if (agentsRes.ok === false) {
    diagnostics.push({
      level: 'error',
      message: `AgentsRegistry load failed: ${agentsRes.errors.map((e) => e.message).join('; ')}`,
    });
    return { graph: makeEmptyCompiledGraph(resolvedFormat, params.source), diagnostics };
  }
  if (skillsRes.ok === false) {
    diagnostics.push({
      level: 'error',
      message: `SkillsRegistry load failed: ${skillsRes.errors.map((e) => e.message).join('; ')}`,
    });
    return { graph: makeEmptyCompiledGraph(resolvedFormat, params.source), diagnostics };
  }
  if (modelsRes.ok === false) {
    diagnostics.push({
      level: 'error',
      message: `ModelsRegistry load failed: ${modelsRes.errors.map((e) => e.message).join('; ')}`,
    });
    return { graph: makeEmptyCompiledGraph(resolvedFormat, params.source), diagnostics };
  }

  const reg = {
    agents: agentsRes.value,
    skills: skillsRes.value,
    models: modelsRes.value,
  };

  const compilerAgent = reg.agents.get('askable.workflow_compiler');
  const systemInstruction =
    compilerAgent?.systemPrompt?.trim() || DEFAULT_WM_COMPILER_SYSTEM_INSTRUCTION;

  const genAI = new GoogleGenerativeAI(params.geminiApiKey);
  const model = genAI.getGenerativeModel({
    model: modelId,
    systemInstruction,
    tools: [{ functionDeclarations: REGISTRY_FUNCTION_DECLARATIONS as never }],
    toolConfig: {
      functionCallingConfig: {
        mode: FunctionCallingMode.AUTO,
      },
    },
  });

  const chat = model.startChat({ history: [] });

  const userMessage = `${buildCompilerUserPrompt(params.source, resolvedFormat, { includeAgenticRegistryHints: true })}

Use the tools to inspect the packaged registries when you need catalog ids or presets. When you are done, respond with a single JSON object (no markdown fences, no commentary) whose shape matches the contract in the prompt above (at minimum a \`steps\` array; optional \`inputSchema\` / \`outputSchema\` at the root).`;

  let result = await chat.sendMessage(userMessage);
  let lastText = '';

  for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
    const response = result.response;
    const calls = response.functionCalls?.();
    if (calls && calls.length > 0) {
      const parts = calls.map((fc) => ({
        functionResponse: {
          name: fc.name,
          response: runRegistryTool(fc.name, (fc.args ?? {}) as Record<string, unknown>, reg),
        },
      }));
      result = await chat.sendMessage(parts as never);
      continue;
    }
    lastText = response.text()?.trim() ?? '';
    if (lastText) break;
    diagnostics.push({ level: 'warn', message: `Compiler model returned empty text (tool round ${round})` });
    result = await chat.sendMessage(
      'You must now output only the final JSON object with a "steps" array and optional root "inputSchema" / "outputSchema". No tools.',
    );
  }

  if (!lastText) {
    diagnostics.push({ level: 'error', message: 'Compiler produced no final JSON after tool loop' });
    return { graph: makeEmptyCompiledGraph(resolvedFormat, params.source), diagnostics };
  }

  let parsed: unknown;
  try {
    parsed = extractJsonObject(lastText);
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Invalid JSON from model';
    diagnostics.push({ level: 'error', message: `LLM output not valid JSON: ${msg}` });
    return { graph: makeEmptyCompiledGraph(resolvedFormat, params.source), diagnostics };
  }

  const stepsUnknown = (parsed as { steps?: unknown }).steps;
  const io = mergeCompilerWorkflowIo(parsed, params, diagnostics);
  const built = buildCompiledGraphFromStepsArray(stepsUnknown, {
    source: params.source,
    resolvedFormat,
    compilerVersion: WM_REGISTRY_TOOL_COMPILER_VERSION,
    workflowInputSchema: io.workflowInputSchema,
    workflowOutputSchema: io.workflowOutputSchema,
  });
  return { graph: built.graph, diagnostics: [...diagnostics, ...built.diagnostics] };
}
