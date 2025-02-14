import React, { useCallback, useEffect, useState, useMemo } from 'react';
import ReactFlow, {
  useNodesState,
  useEdgesState,
  addEdge,
  Background,
  Controls,
} from 'reactflow';
import 'reactflow/dist/style.css';

import Viewport from './components/viewport/Viewport';
import ParameterInspector from './components/inspector/ParameterInspector';
import nodeTypes from './components/flow/NodeTypes';

function NodeEditorApp() {
  const defaultNodeConfig = {
    planeNode: {
      label: 'Plane Node',
      width: 5,
      height: 5,
      widthSegments: 20,
      heightSegments: 20,
    },
    advancedDisplacementNode: {
      label: 'Advanced Displacement',
      amplitude: 1.0,
      frequency: 1.0,
      lacunarity: 2.0,
      gain: 0.5,
      octaves: 4,
      ridged: false,
      waterLevel: 0.0,
      useDomainWarp: false,
      warpStrength: 0.5,
      seed: 12345,
    },
    smoothNode: {
      label: 'Smooth Node',
      smoothFactor: 0.2,
    },
    outputNode: {
      label: 'Output Node',
    },
  };

  const initialNodes = [
    {
      id: 'plane1',
      type: 'planeNode',
      position: { x: 50, y: 50 },
      data: { ...defaultNodeConfig.planeNode },
    },
    {
      id: 'advDisplace1',
      type: 'advancedDisplacementNode',
      position: { x: 300, y: 50 },
      data: {
        ...defaultNodeConfig.advancedDisplacementNode,
        onChange: (newData) => {
          // Update the node's data in the state
          setNodes((nds) =>
            nds.map((node) =>
              node.id === 'advDisplace1' ? { ...node, data: { ...node.data, ...newData } } : node
            )
          );
        },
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
  ];

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const selectedNode = useMemo(
    () => nodes.find((node) => node.id === selectedNodeId),
    [nodes, selectedNodeId]
  );

  const [popupPosition, setPopupPosition] = useState(null);

  const onConnect = useCallback(
    (params) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const onEdgeDoubleClick = useCallback(
    (event, edge) => {
      event.stopPropagation();
      setEdges((eds) => eds.filter((e) => e.id !== edge.id));
    },
    [setEdges]
  );

  const handleNodesChange = useCallback(
    (changes) => onNodesChange(changes),
    [onNodesChange]
  );

  const onSelectionChange = useCallback(({ nodes: selectedNodes }) => {
    if (selectedNodes.length === 1) {
      setSelectedNodeId(selectedNodes[0].id);
    } else {
      setSelectedNodeId(null);
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === ' ') {
        event.preventDefault();
        const x = window.innerWidth / 2 - 100; // Center popup horizontally
        const y = window.innerHeight / 2 - 50; // Center popup vertically
        setPopupPosition({ x, y });
      } else if (event.key.toLowerCase() === 'x' && selectedNodeId) {
        setNodes((prev) => prev.filter((node) => node.id !== selectedNodeId));
        setSelectedNodeId(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedNodeId, setNodes]);

  const handleAddNode = (type) => {
    const newId = `node_${Math.random().toString(36).substr(2, 9)}`;
    const newNode = {
      id: newId,
      type,
      position: { x: Math.random() * 400, y: Math.random() * 400 },
      data: {
        ...defaultNodeConfig[type],
        onChange: (newData) => {
          // Update the node's data in the state
          setNodes((nds) =>
            nds.map((node) =>
              node.id === newId ? { ...node, data: { ...node.data, ...newData } } : node
            )
          );
        },
      },
    };
    setNodes((prev) => [...prev, newNode]);
    setPopupPosition(null); // Close popup after adding a node
  };

  const handleChangeNodeData = useCallback((nodeId, newData) => {
    setNodes((prev) =>
      prev.map((node) => {
        if (node.id === nodeId) {
          return { ...node, data: { ...node.data, ...newData } };
        }
        return node;
      })
    );
  }, []);

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
      }}
    >
      {/* Node Popup Menu */}
      {popupPosition && (
        <div
          style={{
            position: 'absolute',
            left: popupPosition.x,
            top: popupPosition.y,
            padding: '10px',
            background: '#222',
            border: '1px solid #555',
            borderRadius: '4px',
            zIndex: 999,
          }}
        >
          <strong style={{ color: '#fff' }}>Add a Node</strong>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              marginTop: '10px',
            }}
          >
            <button
              style={{
                marginBottom: '5px',
                padding: '5px',
                color: '#fff',
                background: '#333',
                border: '1px solid #555',
                borderRadius: '3px',
                cursor: 'pointer',
              }}
              onClick={() => handleAddNode('planeNode')}
            >
              Plane Node
            </button>
            <button
              style={{
                marginBottom: '5px',
                padding: '5px',
                color: '#fff',
                background: '#333',
                border: '1px solid #555',
                borderRadius: '3px',
                cursor: 'pointer',
              }}
              onClick={() => handleAddNode('advancedDisplacementNode')}
            >
              Advanced Displacement
            </button>
            <button
              style={{
                marginBottom: '5px',
                padding: '5px',
                color: '#fff',
                background: '#333',
                border: '1px solid #555',
                borderRadius: '3px',
                cursor: 'pointer',
              }}
              onClick={() => handleAddNode('smoothNode')}
            >
              Smooth Node
            </button>
            <button
              style={{
                padding: '5px',
                color: '#fff',
                background: '#333',
                border: '1px solid #555',
                borderRadius: '3px',
                cursor: 'pointer',
              }}
              onClick={() => handleAddNode('outputNode')}
            >
              Output Node
            </button>
          </div>
          <button
            style={{
              marginTop: '10px',
              padding: '5px',
              color: '#fff',
              background: '#444',
              border: '1px solid #555',
              borderRadius: '3px',
              cursor: 'pointer',
              width: '100%',
            }}
            onClick={() => setPopupPosition(null)}
          >
            Close
          </button>
        </div>
      )}

      {/* React Flow + Inspector */}
      <div
        style={{
          display: 'grid',
          gridTemplateRows: '60% 40%',
        }}
      >
        <div style={{ borderBottom: '1px solid #ddd' }}>
          <ReactFlow
            nodeTypes={nodeTypes}
            nodes={nodes}
            edges={edges}
            onNodesChange={handleNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onEdgeDoubleClick={onEdgeDoubleClick}
            onSelectionChange={onSelectionChange}
            fitView
          >
            <Controls />
            <Background variant="dots" gap={16} size={0.5} />
          </ReactFlow>
        </div>
        <div style={{ overflow: 'auto', padding: '10px', background: '#111' }}>
          <ParameterInspector
            node={selectedNode}
            onChangeNodeData={handleChangeNodeData}
          />
        </div>
      </div>

      <Viewport nodes={nodes} edges={edges} />
    </div>
  );
}

export default NodeEditorApp;