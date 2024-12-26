import React, { useCallback, useState, useMemo } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { MOUSE } from 'three';

// Noise libraries
import { createNoise2D } from 'simplex-noise';
import { makeNoise2D as openSimplex2D } from 'open-simplex-noise';
import { Noise } from 'noisejs';

// React Flow
import ReactFlow, {
  Handle,
  Position,
  useNodesState,
  useEdgesState,
  addEdge,
  Controls,
  Background,
  ReactFlowProvider
} from 'reactflow';
import 'reactflow/dist/style.css';

/* ------------------------------------------------------------------
   1) Node Components
   We define how each type of node is displayed in the React Flow graph,
   plus input/output “handles” for connecting edges.
------------------------------------------------------------------- */

/** PlaneNode: Creates a subdivided plane. Outputs geometry. */
function PlaneNode({ data }) {
  // data contains { label, width, height, widthSegments, heightSegments }
  return (
    <div style={{ padding: 10, background: '#333', borderRadius: 5, minWidth: 150, color: '#fff' }}>
      <strong>{data.label}</strong>
      {/* Output handle (geometry) */}
      <Handle
        type="source"
        position={Position.Right}
        style={{ top: '50%', background: '#555', width: 12, height: 12, borderRadius: 6 }}
        id="geometryOut"
      />
      <div style={{ marginTop: 8 }}>
        <small>Width: {data.width}</small><br />
        <small>Height: {data.height}</small><br />
        <small>Width Segments: {data.widthSegments}</small><br />
        <small>Height Segments: {data.heightSegments}</small>
      </div>
    </div>
  );
}

/** DisplacementNode: Accepts geometry input, outputs modified geometry. */
function DisplacementNode({ data }) {
  // data contains { label, noiseType, amplitude, frequency }
  return (
    <div style={{ padding: 10, background: '#444', borderRadius: 5, minWidth: 170, color: '#fff' }}>
      <strong>{data.label}</strong>
      {/* Input handle (geometry) */}
      <Handle
        type="target"
        position={Position.Left}
        style={{ top: '50%', background: '#999', width: 12, height: 12, borderRadius: 6 }}
        id="geometryIn"
      />
      {/* Output handle (geometry) */}
      <Handle
        type="source"
        position={Position.Right}
        style={{ top: '50%', background: '#555', width: 12, height: 12, borderRadius: 6 }}
        id="geometryOut"
      />
      <div style={{ marginTop: 8 }}>
        <small>Type: {data.noiseType}</small><br />
        <small>Amplitude: {data.amplitude}</small><br />
        <small>Frequency: {data.frequency}</small>
      </div>
    </div>
  );
}

/** OutputNode: Accepts geometry input, no outputs. 
    In a more complex system, you might have multiple outputs or no explicit "output" node.
*/
function OutputNode({ data }) {
  return (
    <div style={{ padding: 10, background: '#555', borderRadius: 5, minWidth: 120, color: '#fff' }}>
      <strong>{data.label}</strong>
      {/* Input handle (geometry) */}
      <Handle
        type="target"
        position={Position.Left}
        style={{ top: '50%', background: '#999', width: 12, height: 12, borderRadius: 6 }}
        id="geometryIn"
      />
      <div style={{ marginTop: 8 }}>
        <small>Displays final geometry in viewport</small>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------
   2) Node Types for React Flow
   We register each node component with a unique key.
------------------------------------------------------------------- */
const nodeTypes = {
  planeNode: PlaneNode,
  displacementNode: DisplacementNode,
  outputNode: OutputNode
};

/* ------------------------------------------------------------------
   3) Helpers for Building & Traversing the Node Graph
------------------------------------------------------------------- */

/** createPlaneGeometry - produces a subdivided plane geometry. */
function createPlaneGeometry(width, height, widthSegments, heightSegments) {
  const geo = new THREE.PlaneGeometry(width, height, widthSegments, heightSegments);
  return geo;
}

/** displaceGeometry - modifies geometry according to displacement data. */
function displaceGeometry(geometry, { noiseType, amplitude, frequency }) {
  const tempGeo = geometry.clone();
  const positionAttr = tempGeo.getAttribute('position');

  const simplex2D = createNoise2D(Math.random);
  const openSimplex = openSimplex2D(Date.now());
  const noise = new Noise(Math.random());

  for (let i = 0; i < positionAttr.count; i++) {
    const xCoord = positionAttr.getX(i);
    const yCoord = positionAttr.getY(i);

    let noiseValue = 0;
    if (noiseType === 'simplex') {
      noiseValue = simplex2D(xCoord * frequency, yCoord * frequency) * amplitude;
    } else if (noiseType === 'perlin') {
      noiseValue = noise.perlin2(xCoord * frequency, yCoord * frequency) * amplitude;
    } else if (noiseType === 'openSimplex') {
      noiseValue = openSimplex(xCoord * frequency, yCoord * frequency) * amplitude;
    }
    positionAttr.setZ(i, noiseValue);
  }
  positionAttr.needsUpdate = true;
  tempGeo.computeVertexNormals();
  return tempGeo;
}

/**
 * computeFinalGeometry:
 *  - We look for the OutputNode
 *  - Trace backwards through edges to find which node feeds geometry into it,
 *    which node feeds geometry into that node, etc.
 *  - Then we build the geometry step-by-step.
 *  - This is a simple BFS/DFS approach that expects a fairly linear flow:
 *    PlaneNode -> DisplacementNode -> OutputNode
 *  - For multi-step or branching, you'd do a more robust graph traversal.
 */
function computeFinalGeometry(nodes, edges) {
  // 1) Find the output node
  const outNode = nodes.find((n) => n.type === 'outputNode');
  if (!outNode) return null;

  // 2) Recursively find geometry from its connected input
  const visited = new Set();
  return buildGeometryFromNode(outNode, nodes, edges, visited);
}

/** 
 * buildGeometryFromNode:
 * - If the node is a PlaneNode, create plane geometry from its data.
 * - If DisplacementNode, find its input geometry from the connected node, then apply displacement.
 * - If OutputNode, just pass along the geometry from its input node.
 */
function buildGeometryFromNode(node, nodes, edges, visited) {
  if (visited.has(node.id)) {
    // Avoid cycles
    return null;
  }
  visited.add(node.id);

  // Which node is feeding geometry to this node?
  const incomingEdge = edges.find((e) => e.target === node.id && e.targetHandle === 'geometryIn');
  let inputGeometry = null;

  if (incomingEdge) {
    // The geometry is coming from `incomingEdge.source`
    const sourceNode = nodes.find((n) => n.id === incomingEdge.source);
    if (sourceNode) {
      inputGeometry = buildGeometryFromNode(sourceNode, nodes, edges, visited);
    }
  }

  // Now produce or modify geometry based on node type
  switch (node.type) {
    case 'planeNode': {
      // The plane node doesn't rely on input geometry
      const { width, height, widthSegments, heightSegments } = node.data;
      return createPlaneGeometry(width, height, widthSegments, heightSegments);
    }
    case 'displacementNode': {
      // This node modifies the incoming geometry
      if (!inputGeometry) return null;
      const { noiseType, amplitude, frequency } = node.data;
      return displaceGeometry(inputGeometry, { noiseType, amplitude, frequency });
    }
    case 'outputNode': {
      // The output node just passes geometry forward (no modifications)
      return inputGeometry;
    }
    default:
      return null;
  }
}

/* ------------------------------------------------------------------
   4) The 3D Viewport
   Renders the final geometry by traversing the node graph each frame
   or each time nodes/edges change.
------------------------------------------------------------------- */

function Viewport({ nodes, edges }) {
  const finalGeometry = useMemo(() => {
    return computeFinalGeometry(nodes, edges);
  }, [nodes, edges]);

  return (
    <div style={{ width: '100%', height: '100%', background: '#202020' }}>
      <Canvas shadowMap camera={{ position: [5, 5, 5], fov: 50 }}>
        <color attach="background" args={['#202020']} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[10, 10, 5]} intensity={0.8} castShadow shadow-camera-far={50} />
        {finalGeometry && (
          <mesh
            geometry={finalGeometry}
            rotation={[-Math.PI / 2, 0, 0]}
            receiveShadow
            castShadow
          >
            <meshStandardMaterial
              color="#ccc"
              side={THREE.DoubleSide}
              metalness={0}
              roughness={0.5}
            />
          </mesh>
        )}
        <OrbitControls
          enableZoom
          enableRotate
          enablePan
          mouseButtons={{
            LEFT: MOUSE.ROTATE,
            MIDDLE: MOUSE.PAN,
            RIGHT: MOUSE.ROTATE
          }}
        />
      </Canvas>
    </div>
  );
}

/* ------------------------------------------------------------------
   5) Main App with ReactFlow + Viewport
------------------------------------------------------------------- */
function NodeEditorApp() {
  // 1) React Flow node & edge state
  // Each node has: id, type, position, data
  // We'll define plane, displacement, output nodes as defaults
  const initialNodes = [
    {
      id: 'plane1',
      type: 'planeNode',
      position: { x: 50, y: 50 },
      data: {
        label: 'Plane Node',
        width: 5,
        height: 5,
        widthSegments: 10,
        heightSegments: 10
      }
    },
    {
      id: 'displace1',
      type: 'displacementNode',
      position: { x: 300, y: 50 },
      data: {
        label: 'Displacement Node',
        noiseType: 'simplex',
        amplitude: 0.5,
        frequency: 1.0
      }
    },
    {
      id: 'output1',
      type: 'outputNode',
      position: { x: 550, y: 50 },
      data: {
        label: 'Output Node'
      }
    }
  ];

  const initialEdges = [
    // Optionally connect plane -> displacement by default
    // {
    //   id: 'e1-2',
    //   source: 'plane1',
    //   target: 'displace1',
    //   sourceHandle: 'geometryOut', // from plane
    //   targetHandle: 'geometryIn'   // to displacement
    // }
    // Optionally connect displacement -> output
    // {
    //   id: 'e2-3',
    //   source: 'displace1',
    //   target: 'output1',
    //   sourceHandle: 'geometryOut', // from displacement
    //   targetHandle: 'geometryIn'   // to output
    // }
  ];

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // 2) onConnect is called when user drags an edge between two handles
  const onConnect = useCallback(
    (params) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  // 3) onNodeDragStop is called when user drags a node
  const onNodeDragStop = useCallback((event, node) => {
    // We still rely on onNodesChange for updating positions,
    // so often there's nothing else to do here. 
    // But you could do custom logic.
  }, []);

  // 4) Render
  return (
    <div style={{ width: '100vw', height: '100vh', display: 'flex' }}>
      {/* The React Flow editor on the left (2/3), the viewport on the right (1/3) */}
      <div style={{ flex: 2, height: '100%', borderRight: '2px solid #222' }}>
        <ReactFlow
          nodeTypes={nodeTypes}
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeDragStop={onNodeDragStop}
          fitView
          fitViewOptions={{ padding: 0.2 }}
        >
          <Controls />
          <Background variant="dots" gap={12} size={1} />
        </ReactFlow>
      </div>

      {/* The 3D viewport on the right */}
      <div style={{ flex: 1, height: '100%' }}>
        <Viewport nodes={nodes} edges={edges} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------
   6) Wrap in ReactFlowProvider and Export
------------------------------------------------------------------- */
export default function App() {
  return (
    <ReactFlowProvider>
      <NodeEditorApp />
    </ReactFlowProvider>
  );
}
