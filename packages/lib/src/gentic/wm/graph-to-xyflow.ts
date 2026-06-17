import type { CompiledWorkflowGraph, CompiledWorkflowStep } from './compiled-graph-schemas';
import { getOrderedStepsFromGraph } from './graph-nav';

export type CompiledGraphNodeKind = 'task' | 'approval' | 'parallel';

export type CompiledGraphNodeData = {
  stepId: string;
  kind: CompiledWorkflowStep['kind'];
  nodeKind: CompiledGraphNodeKind;
  title?: string;
  order: number;
  agentId?: string;
  shardCount?: number;
  timeoutSeconds?: number;
  onTimeout?: 'reject' | 'approve';
};

export type CompiledGraphFlowNode = {
  id: string;
  type: CompiledGraphNodeKind;
  position: { x: number; y: number };
  data: CompiledGraphNodeData;
};

export type CompiledGraphFlowEdge = {
  id: string;
  source: string;
  target: string;
};

export type CompiledGraphFlowLayout = {
  nodes: CompiledGraphFlowNode[];
  edges: CompiledGraphFlowEdge[];
};

const NODE_HEIGHT = 72;
const GAP_Y = 48;
const PARALLEL_OFFSET_X = 120;

function nodeKindForStep(step: CompiledWorkflowStep): CompiledGraphNodeKind {
  if (step.kind === 'human_approval') return 'approval';
  if (step.kind === 'parallelMap') return 'parallel';
  return 'task';
}

function stepTitle(step: CompiledWorkflowStep): string {
  if (step.title?.trim()) return step.title.trim();
  if (step.kind === 'human_approval') return 'Human approval';
  if (step.kind === 'parallelMap') return 'Parallel map';
  return step.stepId;
}

/** Maps WM `compiledGraphJson` to a read-only xyflow layout (vertical chain). */
export function compiledGraphToXyflow(graph: CompiledWorkflowGraph): CompiledGraphFlowLayout {
  const steps = getOrderedStepsFromGraph(graph);
  if (!steps) {
    return { nodes: [], edges: [] };
  }

  const nodes: CompiledGraphFlowNode[] = steps.map((step, index) => {
    const type = nodeKindForStep(step);
    const x = step.kind === 'parallelMap' ? PARALLEL_OFFSET_X : 0;
    return {
      id: step.stepId,
      type,
      position: { x, y: index * (NODE_HEIGHT + GAP_Y) },
      data: {
        stepId: step.stepId,
        kind: step.kind,
        nodeKind: type,
        title: stepTitle(step),
        order: step.order,
        agentId: step.agentId,
        shardCount: step.parallelMap?.maxShards,
        timeoutSeconds: step.timeoutSeconds,
        onTimeout: step.onTimeout,
      },
    };
  });

  const edges: CompiledGraphFlowEdge[] = [];
  for (let i = 0; i < steps.length - 1; i += 1) {
    const source = steps[i]!.stepId;
    const target = steps[i + 1]!.stepId;
    edges.push({ id: `${source}->${target}`, source, target });
  }

  return { nodes, edges };
}
