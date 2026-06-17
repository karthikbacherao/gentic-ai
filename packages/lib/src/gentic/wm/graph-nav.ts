import {
  compiledWorkflowGraphSchema,
  type CompiledWorkflowGraph,
} from './compiled-graph-schemas';

/** Ordered steps from compiled graph, or null if invalid / empty. */
export function getOrderedStepsFromGraph(graph: unknown): CompiledWorkflowGraph['steps'] | null {
  const parsed = compiledWorkflowGraphSchema.safeParse(graph);
  if (!parsed.success || parsed.data.steps.length === 0) {
    return null;
  }
  return [...parsed.data.steps].sort((a, b) => a.order - b.order);
}

/** Next step after `completedStepId` in execution order, or null if none / unknown step / invalid graph. */
export function getNextStepAfter(
  graph: unknown,
  completedStepId: string,
): CompiledWorkflowGraph['steps'][number] | null {
  const steps = getOrderedStepsFromGraph(graph);
  if (!steps) return null;
  const i = steps.findIndex((s) => s.stepId === completedStepId);
  if (i < 0) return null;
  return steps[i + 1] ?? null;
}

/** Lookup a single step by id (unordered); null if missing or invalid graph. */
export function getWorkflowStepById(
  graph: unknown,
  stepId: string,
): CompiledWorkflowGraph['steps'][number] | null {
  const parsed = compiledWorkflowGraphSchema.safeParse(graph);
  if (!parsed.success || parsed.data.steps.length === 0) {
    return null;
  }
  return parsed.data.steps.find((s) => s.stepId === stepId) ?? null;
}
