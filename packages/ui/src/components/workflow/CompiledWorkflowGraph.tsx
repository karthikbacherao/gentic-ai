'use client';

import * as React from 'react';
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  ReactFlowProvider,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import { Box, Chip, Paper, Typography } from '@mui/material';
import '@xyflow/react/dist/style.css';
import type { CompiledWorkflowGraph } from '@repo/lib/gentic/wm/compiled-graph-schemas';
import {
  compiledGraphToXyflow,
  type CompiledGraphNodeData,
} from '@repo/lib/gentic/wm/graph-to-xyflow';

export type CompiledWorkflowGraphProps = {
  graph: CompiledWorkflowGraph | null;
  selectedStepId?: string | null;
  onStepSelect?: (stepId: string) => void;
  height?: number | string;
  variant?: 'standard' | 'compact' | 'dense';
};

function nodeSx(selected: boolean, accent: string) {
  return {
    px: 1.5,
    py: 1,
    minWidth: 180,
    borderRadius: 1,
    border: 2,
    borderColor: selected ? 'primary.main' : 'divider',
    bgcolor: selected ? 'action.selected' : 'background.paper',
    boxShadow: selected ? 2 : 0,
    borderLeftWidth: 4,
    borderLeftColor: accent,
  } as const;
}

function StepNodeShell({
  data,
  selected,
  accent,
  badge,
}: {
  data: CompiledGraphNodeData;
  selected?: boolean;
  accent: string;
  badge: string;
}) {
  return (
    <Paper elevation={0} sx={nodeSx(Boolean(selected), accent)}>
      <Handle type="target" position={Position.Top} style={{ opacity: 0 }} />
      <Chip label={badge} size="small" sx={{ mb: 0.5 }} />
      <Typography variant="subtitle2" noWrap>
        {data.title ?? data.stepId}
      </Typography>
      <Typography variant="caption" color="text.secondary" display="block">
        {data.stepId}
      </Typography>
      {data.agentId ? (
        <Typography variant="caption" color="text.secondary" display="block">
          Agent: {data.agentId}
        </Typography>
      ) : null}
      <Handle type="source" position={Position.Bottom} style={{ opacity: 0 }} />
    </Paper>
  );
}

function TaskStepNode({ data, selected }: NodeProps<Node<CompiledGraphNodeData>>) {
  return <StepNodeShell data={data} selected={selected} accent="info.main" badge="Task" />;
}

function ApprovalStepNode({ data, selected }: NodeProps<Node<CompiledGraphNodeData>>) {
  return (
    <StepNodeShell data={data} selected={selected} accent="warning.main" badge="Approval" />
  );
}

function ParallelStepNode({ data, selected }: NodeProps<Node<CompiledGraphNodeData>>) {
  return (
    <Paper elevation={0} sx={nodeSx(Boolean(selected), 'secondary.main')}>
      <Handle type="target" position={Position.Top} style={{ opacity: 0 }} />
      <Chip label="Parallel" size="small" color="secondary" sx={{ mb: 0.5 }} />
      <Typography variant="subtitle2" noWrap>
        {data.title ?? data.stepId}
      </Typography>
      <Typography variant="caption" color="text.secondary" display="block">
        {data.shardCount ? `Up to ${data.shardCount} shards` : data.stepId}
      </Typography>
      <Handle type="source" position={Position.Bottom} style={{ opacity: 0 }} />
    </Paper>
  );
}

const nodeTypes = {
  task: TaskStepNode,
  approval: ApprovalStepNode,
  parallel: ParallelStepNode,
};

function CompiledWorkflowGraphInner({
  graph,
  selectedStepId,
  onStepSelect,
  height = 420,
  variant = 'standard',
}: CompiledWorkflowGraphProps) {
  const { nodes, edges } = React.useMemo(() => {
    if (!graph) return { nodes: [], edges: [] };
    const layout = compiledGraphToXyflow(graph);
    return {
      nodes: layout.nodes.map((n) => ({
        ...n,
        selected: n.id === selectedStepId,
        draggable: false,
        connectable: false,
        selectable: true,
      })),
      edges: layout.edges.map((e) => ({
        ...e,
        type: 'smoothstep',
        markerEnd: { type: MarkerType.ArrowClosed },
        animated: false,
      })),
    };
  }, [graph, selectedStepId]);

  const flowHeight =
    variant === 'dense' ? (typeof height === 'number' ? height - 40 : height) : height;

  if (!graph || nodes.length === 0) {
    return (
      <Box
        sx={{
          height: flowHeight,
          border: 1,
          borderColor: 'divider',
          borderRadius: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'action.hover',
        }}
      >
        <Typography variant="body2" color="text.secondary">
          Compile workflow source to preview the graph.
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ height: flowHeight, border: 1, borderColor: 'divider', borderRadius: 1 }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable
        fitView
        fitViewOptions={{ padding: 0.2 }}
        onNodeClick={(_, node) => onStepSelect?.(node.id)}
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={16} />
        <Controls showInteractive={false} />
      </ReactFlow>
    </Box>
  );
}

export function CompiledWorkflowGraph(props: CompiledWorkflowGraphProps) {
  return (
    <ReactFlowProvider>
      <CompiledWorkflowGraphInner {...props} />
    </ReactFlowProvider>
  );
}

export { compiledGraphToXyflow };
