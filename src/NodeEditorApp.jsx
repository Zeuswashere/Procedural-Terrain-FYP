import React, { useState, useEffect, useMemo, useCallback } from 'react';
import ReactFlow, {
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  ReactFlowProvider,
} from 'reactflow';
import 'reactflow/dist/style.css';

import Viewport from './components/viewport/Viewport.jsx';
import NodeDrawer from './components/drawers/NodeDrawer.jsx';
import ParameterInspector from './components/inspector/ParameterInspector.jsx';

import nodeTypes from './components/flow/NodeTypes.js';

const NodeEditorApp = () => {
  // Initial Nodes and Edges
  const initialNodes = [
    {
      id: 'plane1',
      type: 'planeNode',
      position: { x: 100, y: 100 },
      data: {
        label: 'Plane Node',
        width: 5,
        height: 5,
        widthSegments: 40,
        heightSegments: 40,
      },
    },
    {
      id: 'advDisplace1',
      type: 'advancedDisplacementNode',
      position: { x: 400, y: 100 },
      data: {
        label: 'Advanced Displacement',
        amplitude: 1.0,
        frequency: 1.0,
        ridgedFactor: 0.0,
        waterLevel: 0.0,
        useDomainWarp: false,
        warpStrength: 0.5,
        seed: 12345,
      },
    },
    {
      id: 'smooth1',
      type: 'smoothNode',
      position: { x: 700, y: 100 },
      data: {
        label: 'Smooth Node',
        smoothFactor: 0.2,
      },
    },
    {
      id: 'output1',
      type: 'outputNode',
      position: { x: 1000, y: 100 },
      data: {
        label: 'Output Node',
      },
    },
  ];

  const initialEdges = [
    {
      id: 'e1-2',
      source: 'plane1',
      target: 'advDisplace1',
      sourceHandle: 'geometryOut',
      targetHandle: 'geometryIn',
    },
    {
      id: 'e2-3',
      source: 'advDisplace1',
      target: 'smooth1',
      sourceHandle: 'geometryOut',
      targetHandle: 'geometryIn',
    },
    {
      id: 'e3-4',
      source: 'smooth1',
      target: 'output1',
      sourceHandle: 'geometryOut',
      targetHandle: 'geometryIn',
    },
  ];

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [selectedNodeId, setSelectedNodeId] = useState(null);

  // Get the currently selected node
  const selectedNode = useMemo(
    () => nodes.find((node) => node.id === selectedNodeId),
    [nodes, selectedNodeId]
  );

  // Drawer State
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const onConnect = useCallback(
    (params) => setEdges((edges) => addEdge(params, edges)),
    [setEdges]
  );

  const onSelectionChange = useCallback(({ nodes: selectedNodes }) => {
    if (selectedNodes.length === 1) {
      setSelectedNodeId(selectedNodes[0].id);
    } else {
      setSelectedNodeId(null);
    }
  }, []);

  const handleAddNode = (type) => {
    const newNode = {
      id: `node_${Math.random().toString(36).substr(2, 9)}`,
      type,
      position: { x: Math.random() * 800, y: Math.random() * 400 },
      data: {
        label: `${type} Node`,
        ...getDefaultNodeData(type),
      },
    };

    setNodes((nodes) => [...nodes, newNode]);
  };

  const handleNodeDataChange = (nodeId, newData) => {
    setNodes((nodes) =>
      nodes.map((node) =>
        node.id === nodeId ? { ...node, data: { ...node.data, ...newData } } : node
      )
    );
  };

  const getDefaultNodeData = (type) => {
    switch (type) {
      case 'planeNode':
        return {
          width: 5,
          height: 5,
          widthSegments: 40,
          heightSegments: 40,
        };
      case 'advancedDisplacementNode':
        return {
          amplitude: 1.0,
          frequency: 1.0,
          ridgedFactor: 0.0,
          waterLevel: 0.0,
          useDomainWarp: false,
          warpStrength: 0.5,
          seed: 12345,
        };
      case 'smoothNode':
        return {
          smoothFactor: 0.2,
        };
      default:
        return {};
    }
  };

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === ' ') {
        e.preventDefault();
        setIsDrawerOpen((isOpen) => !isOpen);
      } else if (e.key === 'x' && selectedNodeId) {
        setNodes((nodes) => nodes.filter((node) => node.id !== selectedNodeId));
        setSelectedNodeId(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedNodeId]);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', height: '100vh' }}>
      {/* Left Column: Flow and Inspector */}
      <div style={{ display: 'grid', gridTemplateRows: '60% 40%' }}>
        {/* React Flow */}
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onSelectionChange={onSelectionChange}
          nodeTypes={nodeTypes}
          fitView
        >
          <Controls />
          <Background variant="dots" />
        </ReactFlow>

        {/* Parameter Inspector */}
        <ParameterInspector node={selectedNode} onChangeNodeData={handleNodeDataChange} />
      </div>

      {/* Right Column: Viewport */}
      <Viewport nodes={nodes} edges={edges} />

      {/* Node Drawer */}
      <NodeDrawer isOpen={isDrawerOpen} onAddNode={handleAddNode} onClose={() => setIsDrawerOpen(false)} />
    </div>
  );
};

const App = () => (
  <ReactFlowProvider>
    <NodeEditorApp />
  </ReactFlowProvider>
);

export default App;
