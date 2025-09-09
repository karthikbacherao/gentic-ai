import { applyNodeChanges, applyEdgeChanges } from '@xyflow/react';
import { nanoid } from 'nanoid';
//import { create } from 'zustand';
import { createWithEqualityFn as create } from 'zustand/traditional';
import { Position } from '@xyflow/react';

export const useStore = create((set, get) => ({
  nodes: [],
  edges: [],
  isRunning: () => { console.log('is running'); return false },
  toggleAudio: () => { console.log('toggle audio'); set({ isRunning: true }) },

  onNodesChange(changes) {
    set({
      nodes: applyNodeChanges(changes, get().nodes),
    });
  },

  createNode(type, x, y) {
    const id = nanoid();

    switch (type) {
      case 'taskNode': {
        const data = { label: 'Task Node', prompt: '', processor: 'processor-1', model: 'model-1', isParallel: false};
        const position = { x: 200, y: 100 };

        set({ nodes: [...get().nodes, { id, type, data, position }] });
        break;
      }

      case 'resultsNode': {
        const data = { label: 'Results Node', prompt: '', processor: 'processor-1', model: 'model-1', isParallel: false};
        const position = { x: 200, y: 0 };

        set({ nodes: [...get().nodes, { id, type, data, position }] });

        break;
      }

      case 'outputNode': {
        const data = { label: 'Output Node', resultsType: 'email', emailID: '' };
        const position = { x: 200, y: 0 };

        set({ nodes: [...get().nodes, { id, type, data, position }] });

        break;
      }

    }
  },

  updateNode(id, data) {
    //updateAudioNode(id, data);
    set({
      nodes: get().nodes.map((node) =>
        node.id === id
          ? { ...node, data: Object.assign(node.data, data) }
          : node,
      ),
    });
  },

  onNodesDelete(deleted) {
    for (const { id } of deleted) {
      //removeAudioNode(id);
    }
  },

  onEdgesChange(changes) {
    set({
      edges: applyEdgeChanges(changes, get().edges),
    });
  },

	getNodes: (nodes) => {
    return get({ nodes });
  },

  getEdges: (edges) => {
    return get({ edges });
  },

	setNodes: (nodes) => {
    set({ nodes });
  },

  setEdges: (edges) => {
    set({ edges });
  },

  addEdge(data) {
    const id = nanoid(6);
    const edge = { id, ...data };

    //connect(edge.source, edge.target);
    set({ edges: [edge, ...get().edges] });
  },

  onEdgesDelete(deleted) {
    //for ({ source, target } of deleted) {
      //disconnect(source, target);
    //}
  },
}));

