import {
  compiledWorkflowGraphSchema,
  type CompiledWorkflowGraph,
} from './compile-workflow-llm';

/** First step in execution order from a compiled graph, or null if none / invalid. */
export function getFirstWorkflowStep(
  graph: unknown,
): CompiledWorkflowGraph['steps'][number] | null {
  const parsed = compiledWorkflowGraphSchema.safeParse(graph);
  if (!parsed.success || parsed.data.steps.length === 0) {
    return null;
  }
  const sorted = [...parsed.data.steps].sort((a, b) => a.order - b.order);
  return sorted[0] ?? null;
}
