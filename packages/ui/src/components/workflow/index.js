/* 
 * code from reactflow website
 */
'use client';
import React, { useState, useCallback, useEffect } from 'react';
import lz from 'lzutf8';
import { Position } from '@xyflow/react';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Panel,
	Controls,
  useReactFlow,
	MarkerType,
 	useNodesState,
  useEdgesState,
} from '@xyflow/react';
import { Typography } from '@mui/material';
import '@xyflow/react/dist/style.css';
import { shallow } from 'zustand/shallow';
import { Button } from '@mui/material';
import { useStore } from './store';
import InputNode from './nodes/inputnode';
import TaskNode from './nodes/tasknode';
import ResultsNode from './nodes/resultsnode';
import OutputNode from './nodes/outputnode';
import CustomConnectionLine from './CustomConnectionLine';

const nodeTypes = {
	inputNode: InputNode,
	taskNode: TaskNode,
	resultsNode: ResultsNode,
	outputNode: OutputNode,
};

const connectionLineStyle = {
  strokeWidth: 3,
	stroke: 'black',
};

const defaultEdgeOptions = {
  style: { strokeWidth: 3, stroke: 'black' },
  markerEnd: {
    type: MarkerType.ArrowClosed,
    color: 'black',
  },
};

/*
 * remove attribution for now. Remember to add MIT license and read https://reactflow.dev/pro
 * for production
 */
const proOptions = { hideAttribution: true };

const selector = (store) => ({
  nodes: store.nodes,
  edges: store.edges,
	getNodes: store.getNodes,
	getEdges: store.getEdges,
  onNodesChange: store.onNodesChange,
  onNodesDelete: store.onNodesDelete,
  onEdgesChange: store.onEdgesChange,
  onEdgesDelete: store.onEdgesDelete,
	setNodes: store.setNodes,
	setEdges: store.setEdges,
  addEdge: store.addEdge,
  addInputNode: () => store.createNode('inputNode'),
  addTaskNode: () => store.createNode('taskNode'),
  addResultsNode: () => store.createNode('resultsNode'),
  addOutputNode: () => store.createNode('outputNode'),
});

const flowKey = 'workflow-manager';

export default function App({ initialNodes, initialEdges, agentID }) {

  const store = useStore(selector, shallow);
  const [rfInstance, setRfInstance] = useState(null);
	const [ controlStatus, setControlStatus ] = useState('');

	useEffect(() => {
		// set initial nodes/edges from saved state.
		useStore.getState().setNodes(initialNodes); 
		useStore.getState().setEdges(initialEdges); 
	}, []);

	async function saveNodesAndEdges(wid, flowState) {

		console.log('saving workflow state: ', flowState);
   	const pg = (lz.encodeBase64(lz.compress(flowState)));
		var data = encodeURIComponent(pg);
		console.log(data);

		/*
		 * Post to https://mapi.atomickart.com
		 * with the following parameters:
		 * { workflowID: wid, workflowState: data }
		 */
		var workflowData = {	
			workflowID: wid,
			workflowState: data
		};

		const requestOptions = {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(workflowData)
		};
		var resp = await fetch('https://mapi.atomickart.com/saveWorkflowState', requestOptions);
		var respJson = await resp.text();
		console.log(respJson);

	}

	async function publishAgent() {
		await onSave();
		setControlStatus("Agent Published. Click View Agent to interact with the agent");
	}

	const onSave = useCallback(() => {
		console.log('saving flow: ', rfInstance);
    if (rfInstance) {
      //const flow = rfInstance.toObject();
			const nodes = store.getNodes();
			const edges = store.getEdges();
			const flow = { nodes, edges };

      localStorage.setItem(flowKey, JSON.stringify(nodes));
			saveNodesAndEdges(agentID, JSON.stringify(flow));
			console.log(JSON.stringify(nodes));
		
			setControlStatus("Agent Saved.");
    }
  }, [rfInstance]);

  const onRestore = useCallback(() => {
    const restoreFlow = async () => {
      const flow = JSON.parse(localStorage.getItem(flowKey));
			console.log(flow);

      if (flow) {
        ///const { x = 0, y = 0, zoom = 1 } = flow.viewport;
        //store.setNodes(flow.nodes || []);
        //store.setEdges(flow.edges || []);
        //setViewport({ x, y, zoom });
      }
    };

    restoreFlow();
  }, []);

  return (
    <ReactFlowProvider>
        <ReactFlow
          nodeTypes={nodeTypes}
          nodes={store.nodes}
          edges={store.edges}
          onNodesChange={store.onNodesChange}
          onNodesDelete={store.onNodesDelete}
          onEdgesChange={store.onEdgesChange}
          onEdgesDelete={store.onEdgesDelete}
          onConnect={store.addEdge}
					onInit={setRfInstance}
					defaultEdgeOptions={defaultEdgeOptions}
      		connectionLineComponent={CustomConnectionLine}
      		connectionLineStyle={connectionLineStyle}
					proOptions={proOptions} 	
          fitView
        >
			 	<Background style={{background: '#eee'}} />
      	<Controls />
				<Panel position="top" style={{ background: '#fff', p: 2 }}>
            <Button sx={{m:1}} variant="outlined"
              onClick={store.addTaskNode}>
              Add Task 
            </Button>
					  <Button sx={{m:1}} variant="outlined"
              onClick={store.addResultsNode}>
              Results
            </Button>
					  <Button sx={{m:1}} variant="outlined"
              onClick={store.addOutputNode}>
              Output
            </Button>
       	</Panel>
				<Background />
				<Panel position="bottom-right" style={{ background: '#fff', p: 2 }}>
            <Button sx={{m:1}} variant="outlined"
              onClick={onSave}>
							Save Agent
            </Button>
						<Button sx={{m:1}} variant="outlined"
							href={`/agents/${agentID}`}>
							View Agent
            </Button>
				   <Button sx={{m:1}} variant="contained"
              onClick={publishAgent}>
							Publish Agent
            </Button>
						{ 
							controlStatus.length > 0 && 
							<Typography sx={{ ml: 1}}> { controlStatus } </Typography>
						}	
       	</Panel>
        </ReactFlow>
    </ReactFlowProvider>
  );
}
