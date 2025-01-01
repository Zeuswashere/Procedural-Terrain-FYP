import React, {
  useCallback,
  useMemo,
  useState,
  useEffect
} from 'react';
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
   1) Node Components for the Graph (Display Only)
------------------------------------------------------------------- */

const geometryHandleStyle = {
  background: '#2ecc71',
  width: 12,
  height: 12,
  borderRadius: 6
};

function PlaneNode({ data }) {
  return (
    <div style={{ padding: 10, background: '#333', borderRadius: 5, minWidth: 120, color: '#fff' }}>
      <strong>{data.label}</strong>
      <Handle
        type="source"
        position={Position.Right}
        id="geometryOut"
        style={{ ...geometryHandleStyle, top: '50%' }}
      />
    </div>
  );
}

function DisplacementNode({ data }) {
  return (
    <div style={{ padding: 10, background: '#444', borderRadius: 5, minWidth: 120, color: '#fff' }}>
      <strong>{data.label}</strong>
      <Handle
        type="target"
        position={Position.Left}
        id="geometryIn"
        style={{ ...geometryHandleStyle, top: '50%' }}
      />
      <Handle
        type="source"
        position={Position.Right}
        id="geometryOut"
        style={{ ...geometryHandleStyle, top: '50%' }}
      />
    </div>
  );
}

function AdvancedDisplacementNode({ data }) {
  return (
    <div style={{ padding: 10, background: '#626262', borderRadius: 5, minWidth: 160, color: '#fff' }}>
      <strong>{data.label}</strong>
      <Handle
        type="target"
        position={Position.Left}
        id="geometryIn"
        style={{ ...geometryHandleStyle, top: '50%' }}
      />
      <Handle
        type="source"
        position={Position.Right}
        id="geometryOut"
        style={{ ...geometryHandleStyle, top: '50%' }}
      />
    </div>
  );
}

function SmoothNode({ data }) {
  return (
    <div style={{ padding: 10, background: '#555', borderRadius: 5, minWidth: 140, color: '#fff' }}>
      <strong>{data.label}</strong>
      <Handle
        type="target"
        position={Position.Left}
        id="geometryIn"
        style={{ ...geometryHandleStyle, top: '50%' }}
      />
      <Handle
        type="source"
        position={Position.Right}
        id="geometryOut"
        style={{ ...geometryHandleStyle, top: '50%' }}
      />
    </div>
  );
}

function OutputNode({ data }) {
  return (
    <div style={{ padding: 10, background: '#555', borderRadius: 5, minWidth: 120, color: '#fff' }}>
      <strong>{data.label}</strong>
      <Handle
        type="target"
        position={Position.Left}
        id="geometryIn"
        style={{ ...geometryHandleStyle, top: '50%' }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------
   2) Node Types for React Flow
------------------------------------------------------------------- */
const nodeTypes = {
  planeNode: PlaneNode,
  displacementNode: DisplacementNode,
  advancedDisplacementNode: AdvancedDisplacementNode,
  smoothNode: SmoothNode,
  outputNode: OutputNode
};

/* ------------------------------------------------------------------
   3) Noise & Geometry Helpers
------------------------------------------------------------------- */

function mulberry32(seed) {
  return function() {
    let t = (seed += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Basic plane geometry
function createPlaneGeometry(width, height, widthSegments, heightSegments) {
  return new THREE.PlaneGeometry(width, height, widthSegments, heightSegments);
}

// Simple displacement node
function displaceGeometry(geometry, { noiseType, amplitude, frequency, seed }) {
  const seedValue = Number.isFinite(seed) ? seed : 0;
  const rng = mulberry32(seedValue);
  const simplex2D = createNoise2D(rng);
  const openSimplex = openSimplex2D(seedValue);
  const noise = new Noise(seedValue);

  const tempGeo = geometry.clone();
  const positionAttr = tempGeo.getAttribute('position');

  for (let i = 0; i < positionAttr.count; i++) {
    const xCoord = positionAttr.getX(i);
    const yCoord = positionAttr.getY(i);

    let noiseValue = 0;
    switch (noiseType) {
      case 'simplex':
        noiseValue = simplex2D(xCoord * frequency, yCoord * frequency) * amplitude;
        break;
      case 'perlin':
        noiseValue = noise.perlin2(xCoord * frequency, yCoord * frequency) * amplitude;
        break;
      case 'openSimplex':
        noiseValue = openSimplex(xCoord * frequency, yCoord * frequency) * amplitude;
        break;
      default:
        break;
    }

    positionAttr.setZ(i, noiseValue);
  }

  positionAttr.needsUpdate = true;
  tempGeo.computeVertexNormals();
  return tempGeo;
}

// Advanced displacement node
function applyAdvancedDisplacement(geometry, data) {
  const {
    amplitude,
    frequency,
    ridgedFactor,
    waterLevel,
    useDomainWarp,
    warpStrength,
    seed
  } = data;

  const seedValue = Number.isFinite(seed) ? seed : 12345;
  const rng = mulberry32(seedValue);
  const simplex2D = createNoise2D(rng);

  const tempGeo = geometry.clone();
  const positionAttr = tempGeo.getAttribute('position');

  // amplitude scaling => amplitude=2 => old 0.25
  const amplitudeScale = 0.125;
  const effectiveAmplitude = amplitude * amplitudeScale;

  for (let i = 0; i < positionAttr.count; i++) {
    let xCoord = positionAttr.getX(i);
    let yCoord = positionAttr.getY(i);

    // domain warp
    if (useDomainWarp) {
      const warpX = simplex2D(xCoord * 0.5, yCoord * 0.5) * warpStrength;
      const warpY = simplex2D(yCoord * 0.5, xCoord * 0.5) * warpStrength;
      xCoord += warpX;
      yCoord += warpY;
    }

    const baseVal = simplex2D(xCoord * frequency, yCoord * frequency);
    const ridgedVal = Math.abs(baseVal);

    let finalDisp = baseVal * effectiveAmplitude + ridgedVal * ridgedFactor * effectiveAmplitude;

    if (finalDisp < waterLevel) {
      finalDisp = waterLevel - Math.abs(finalDisp - waterLevel);
    }

    positionAttr.setZ(i, finalDisp);
  }

  positionAttr.needsUpdate = true;
  tempGeo.computeVertexNormals();
  return tempGeo;
}

// Smooth node: single-pass 2D blur on plane geometry
function smoothPlaneGeometry(geometry, smoothFactor) {
  const params = geometry.parameters;
  if (!params || typeof params.widthSegments !== 'number' || typeof params.heightSegments !== 'number') {
    console.warn('smoothPlaneGeometry: geometry is not a standard PlaneGeometry with segments.');
    return geometry;
  }

  const wSegs = params.widthSegments;
  const hSegs = params.heightSegments;
  const cols = wSegs + 1;
  const rows = hSegs + 1;

  const position = geometry.getAttribute('position');
  const vertexCount = position.count;

  // build zMap
  const zMap = [];
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    zMap[r] = new Float32Array(cols);
    for (let c = 0; c < cols; c++) {
      zMap[r][c] = position.getZ(idx);
      idx++;
    }
  }

  // newZMap
  const newZMap = [];
  for (let r = 0; r < rows; r++) {
    newZMap[r] = new Float32Array(cols);
  }

  // average neighbors
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let sum = 0;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const rr = r + dr;
          const cc = c + dc;
          if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) {
            sum += zMap[rr][cc];
            count++;
          }
        }
      }
      const avg = sum / count;
      const oldZ = zMap[r][c];
      const newZ = oldZ * (1 - smoothFactor) + avg * smoothFactor;
      newZMap[r][c] = newZ;
    }
  }

  idx = 0;
  for (let rr = 0; rr < rows; rr++) {
    for (let cc = 0; cc < cols; cc++) {
      position.setZ(idx, newZMap[rr][cc]);
      idx++;
    }
  }

  position.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

function addVertexColors(geometry, config = {}) {
  const {
    waterLevel = -0.2,
    grassLevel = 0.1,
    mountainLevel = 0.4,
    peakLevel = 0.8,
    waterColor = new THREE.Color(0x0077be),
    sandColor = new THREE.Color(0xc2b280),
    grassColor = new THREE.Color(0x567d46),
    mountainColor = new THREE.Color(0x8b7355),
    peakColor = new THREE.Color(0xffffff)
  } = config;

  const positions = geometry.getAttribute('position');
  const colors = new Float32Array(positions.count * 3);
  const colorAttribute = new THREE.BufferAttribute(colors, 3);

  for (let i = 0; i < positions.count; i++) {
    const height = positions.getZ(i);
    let color = new THREE.Color();

    if (height < waterLevel) {
      color.copy(waterColor);
    } else if (height < grassLevel) {
      const t = (height - waterLevel) / (grassLevel - waterLevel);
      color.lerpColors(sandColor, grassColor, t);
    } else if (height < mountainLevel) {
      const t = (height - grassLevel) / (mountainLevel - grassLevel);
      color.lerpColors(grassColor, mountainColor, t);
    } else {
      const t = Math.min((height - mountainLevel) / (peakLevel - mountainLevel), 1);
      color.lerpColors(mountainColor, peakColor, t);
    }

    colorAttribute.setXYZ(i, color.r, color.g, color.b);
  }

  geometry.setAttribute('color', colorAttribute);
  return geometry;
}

/* ------------------------------------------------------------------
   4) Build geometry from node graph
------------------------------------------------------------------- */
function computeFinalGeometry(nodes, edges) {
  const outNode = nodes.find((n) => n.type === 'outputNode');
  if (!outNode) return null;

  const visited = new Set();
  const finalGeometry = buildGeometryFromNode(outNode, nodes, edges, visited);
  
  if (finalGeometry) {
    // Add vertex colors based on height
    addVertexColors(finalGeometry);
  }

  return finalGeometry;
}

function buildGeometryFromNode(node, nodes, edges, visited) {
  if (visited.has(node.id)) return null;
  visited.add(node.id);

  const incomingEdge = edges.find(
    (e) => e.target === node.id && e.targetHandle === 'geometryIn'
  );
  let inputGeometry = null;

  if (incomingEdge) {
    const sourceNode = nodes.find((n) => n.id === incomingEdge.source);
    if (sourceNode) {
      inputGeometry = buildGeometryFromNode(sourceNode, nodes, edges, visited);
    }
  }

  switch (node.type) {
    case 'planeNode': {
      const { width, height, widthSegments, heightSegments } = node.data;
      return createPlaneGeometry(width, height, widthSegments, heightSegments);
    }
    case 'displacementNode': {
      if (!inputGeometry) return null;
      const { noiseType, amplitude, frequency, seed } = node.data;
      return displaceGeometry(inputGeometry, { noiseType, amplitude, frequency, seed });
    }
    case 'advancedDisplacementNode': {
      if (!inputGeometry) return null;
      return applyAdvancedDisplacement(inputGeometry, node.data);
    }
    case 'smoothNode': {
      if (!inputGeometry) return null;
      const { smoothFactor } = node.data;
      const clone = inputGeometry.clone();
      return smoothPlaneGeometry(clone, smoothFactor);
    }
    case 'outputNode':
      return inputGeometry;
    default:
      return null;
  }
}

/* ------------------------------------------------------------------
   5) 3D Viewport
------------------------------------------------------------------- */
function Viewport({ nodes, edges }) {
  const finalGeometry = useMemo(() => computeFinalGeometry(nodes, edges), [nodes, edges]);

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
              vertexColors={true}
              side={THREE.DoubleSide}
              metalness={0}
              roughness={0.7}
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
   6) Inspector Subcomponents
------------------------------------------------------------------- */

// PlaneInspector, DisplacementInspector, AdvancedDisplacementInspector
// (with Mountains, Valleys, Canyons), SmoothInspector, OutputInspector
// Same as previous, ensuring advanced parameters are included

function PlaneInspector({ node, onChangeNodeData }) {
  const { label, width, height, widthSegments, heightSegments } = node.data;

  const [localWidth, setLocalWidth] = useState(String(width));
  const [localHeight, setLocalHeight] = useState(String(height));
  const [localWidthSeg, setLocalWidthSeg] = useState(String(widthSegments));
  const [localHeightSeg, setLocalHeightSeg] = useState(String(heightSegments));

  useEffect(() => {
    setLocalWidth(String(width));
    setLocalHeight(String(height));
    setLocalWidthSeg(String(widthSegments));
    setLocalHeightSeg(String(heightSegments));
  }, [width, height, widthSegments, heightSegments]);

  const commitWidth = useCallback(() => {
    const val = parseFloat(localWidth);
    onChangeNodeData(node.id, { width: isNaN(val) ? 1 : val });
  }, [localWidth, node.id, onChangeNodeData]);

  const commitHeight = useCallback(() => {
    const val = parseFloat(localHeight);
    onChangeNodeData(node.id, { height: isNaN(val) ? 1 : val });
  }, [localHeight, node.id, onChangeNodeData]);

  const commitWidthSeg = useCallback(() => {
    const val = parseInt(localWidthSeg, 10);
    onChangeNodeData(node.id, { widthSegments: isNaN(val) ? 1 : val });
  }, [localWidthSeg, node.id, onChangeNodeData]);

  const commitHeightSeg = useCallback(() => {
    const val = parseInt(localHeightSeg, 10);
    onChangeNodeData(node.id, { heightSegments: isNaN(val) ? 1 : val });
  }, [localHeightSeg, node.id, onChangeNodeData]);

  return (
    <div style={{ padding: 10 }}>
      <h3>{label}</h3>
      <div>
        <label>Width:</label>
        <input
          type="text"
          value={localWidth}
          onChange={(e) => setLocalWidth(e.target.value)}
          onBlur={commitWidth}
          onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
        />
      </div>
      <div>
        <label>Height:</label>
        <input
          type="text"
          value={localHeight}
          onChange={(e) => setLocalHeight(e.target.value)}
          onBlur={commitHeight}
          onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
        />
      </div>
      <div>
        <label>Width Segments:</label>
        <input
          type="text"
          value={localWidthSeg}
          onChange={(e) => setLocalWidthSeg(e.target.value)}
          onBlur={commitWidthSeg}
          onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
        />
      </div>
      <div>
        <label>Height Segments:</label>
        <input
          type="text"
          value={localHeightSeg}
          onChange={(e) => setLocalHeightSeg(e.target.value)}
          onBlur={commitHeightSeg}
          onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
        />
      </div>
    </div>
  );
}

function DisplacementInspector({ node, onChangeNodeData }) {
  const { label, noiseType, amplitude, frequency, seed } = node.data;

  const [localNoiseType, setLocalNoiseType] = useState(noiseType);
  const [localAmplitude, setLocalAmplitude] = useState(String(amplitude));
  const [localFrequency, setLocalFrequency] = useState(String(frequency));
  const [localSeed, setLocalSeed] = useState(String(seed));

  useEffect(() => {
    setLocalNoiseType(noiseType);
    setLocalAmplitude(String(amplitude));
    setLocalFrequency(String(frequency));
    setLocalSeed(String(seed));
  }, [noiseType, amplitude, frequency, seed]);

  const commitAmplitude = useCallback(() => {
    const val = parseFloat(localAmplitude);
    onChangeNodeData(node.id, { amplitude: isNaN(val) ? 0.5 : val });
  }, [localAmplitude, node.id, onChangeNodeData]);

  const commitFrequency = useCallback(() => {
    const val = parseFloat(localFrequency);
    onChangeNodeData(node.id, { frequency: isNaN(val) ? 1.0 : val });
  }, [localFrequency, node.id, onChangeNodeData]);

  const commitSeed = useCallback(() => {
    const val = parseInt(localSeed, 10);
    onChangeNodeData(node.id, { seed: isNaN(val) ? 12345 : val });
  }, [localSeed, node.id, onChangeNodeData]);

  const commitNoiseType = useCallback(() => {
    onChangeNodeData(node.id, { noiseType: localNoiseType });
  }, [localNoiseType, onChangeNodeData, node.id]);

  return (
    <div style={{ padding: 10 }}>
      <h3>{label}</h3>
      <div>
        <label>Noise Type:</label>
        <select
          value={localNoiseType}
          onChange={(e) => setLocalNoiseType(e.target.value)}
          onBlur={commitNoiseType}
        >
          <option value="simplex">Simplex</option>
          <option value="perlin">Perlin</option>
          <option value="openSimplex">Open Simplex</option>
        </select>
      </div>
      <div>
        <label>Amplitude:</label>
        <input
          type="text"
          value={localAmplitude}
          onChange={(e) => setLocalAmplitude(e.target.value)}
          onBlur={commitAmplitude}
          onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
        />
      </div>
      <div>
        <label>Frequency:</label>
        <input
          type="text"
          value={localFrequency}
          onChange={(e) => setLocalFrequency(e.target.value)}
          onBlur={commitFrequency}
          onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
        />
      </div>
      <div>
        <label>Seed:</label>
        <input
          type="text"
          value={localSeed}
          onChange={(e) => setLocalSeed(e.target.value)}
          onBlur={commitSeed}
          onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
        />
      </div>
    </div>
  );
}

function AdvancedDisplacementInspector({ node, onChangeNodeData }) {
  const {
    label,
    amplitude,
    frequency,
    ridgedFactor,
    waterLevel,
    useDomainWarp,
    warpStrength,
    seed
  } = node.data;

  const [localAmplitude, setLocalAmplitude] = useState(String(amplitude));
  const [localFrequency, setLocalFrequency] = useState(String(frequency));
  const [localRidged, setLocalRidged] = useState(String(ridgedFactor));
  const [localWaterLevel, setLocalWaterLevel] = useState(String(waterLevel));
  const [localUseWarp, setLocalUseWarp] = useState(useDomainWarp);
  const [localWarpStr, setLocalWarpStr] = useState(String(warpStrength));
  const [localSeed, setLocalSeed] = useState(String(seed));

  useEffect(() => {
    setLocalAmplitude(String(amplitude));
    setLocalFrequency(String(frequency));
    setLocalRidged(String(ridgedFactor));
    setLocalWaterLevel(String(waterLevel));
    setLocalUseWarp(useDomainWarp);
    setLocalWarpStr(String(warpStrength));
    setLocalSeed(String(seed));
  }, [
    amplitude,
    frequency,
    ridgedFactor,
    waterLevel,
    useDomainWarp,
    warpStrength,
    seed
  ]);

  const commitAmplitude = useCallback(() => {
    const val = parseFloat(localAmplitude);
    onChangeNodeData(node.id, { amplitude: isNaN(val) ? 1.0 : val });
  }, [localAmplitude, onChangeNodeData, node.id]);

  const commitFrequency = useCallback(() => {
    const val = parseFloat(localFrequency);
    onChangeNodeData(node.id, { frequency: isNaN(val) ? 1.0 : val });
  }, [localFrequency, onChangeNodeData, node.id]);

  const commitRidged = useCallback(() => {
    const val = parseFloat(localRidged);
    onChangeNodeData(node.id, { ridgedFactor: isNaN(val) ? 0.0 : val });
  }, [localRidged, onChangeNodeData, node.id]);

  const commitWaterLevel = useCallback(() => {
    const val = parseFloat(localWaterLevel);
    onChangeNodeData(node.id, { waterLevel: isNaN(val) ? 0.0 : val });
  }, [localWaterLevel, onChangeNodeData, node.id]);

  const commitUseWarp = useCallback(() => {
    onChangeNodeData(node.id, { useDomainWarp: localUseWarp });
  }, [localUseWarp, onChangeNodeData, node.id]);

  const commitWarpStr = useCallback(() => {
    const val = parseFloat(localWarpStr);
    onChangeNodeData(node.id, { warpStrength: isNaN(val) ? 0.5 : val });
  }, [localWarpStr, onChangeNodeData, node.id]);

  const commitSeed = useCallback(() => {
    const val = parseInt(localSeed, 10);
    onChangeNodeData(node.id, { seed: isNaN(val) ? 12345 : val });
  }, [localSeed, onChangeNodeData, node.id]);

  // Additional presets
  const setMountains = () => {
    onChangeNodeData(node.id, {
      amplitude: 2.0,
      frequency: 1.0,
      ridgedFactor: 1.2,
      waterLevel: 0.0,
      useDomainWarp: false,
      warpStrength: 0.5,
      seed: 12345
    });
  };

  const setValleys = () => {
    onChangeNodeData(node.id, {
      amplitude: 1.0,
      frequency: 0.8,
      ridgedFactor: 0.0,
      waterLevel: 0.2,
      useDomainWarp: false,
      warpStrength: 0.5,
      seed: 12345
    });
  };

  const setCanyons = () => {
    onChangeNodeData(node.id, {
      amplitude: 1.5,
      frequency: 2.0,
      ridgedFactor: 1.2,
      waterLevel: -0.4,
      useDomainWarp: true,
      warpStrength: 0.8,
      seed: 999
    });
  };

  return (
    <div style={{ padding: 10 }}>
      <h3>{label}</h3>

      <div>
        <label>Amplitude:</label>
        <input
          type="text"
          value={localAmplitude}
          onChange={(e) => setLocalAmplitude(e.target.value)}
          onBlur={commitAmplitude}
          onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
        />
      </div>
      <div>
        <label>Frequency:</label>
        <input
          type="text"
          value={localFrequency}
          onChange={(e) => setLocalFrequency(e.target.value)}
          onBlur={commitFrequency}
          onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
        />
      </div>
      <div>
        <label>Ridged Factor:</label>
        <input
          type="text"
          value={localRidged}
          onChange={(e) => setLocalRidged(e.target.value)}
          onBlur={commitRidged}
          onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
        />
      </div>
      <div>
        <label>Water Level:</label>
        <input
          type="text"
          value={localWaterLevel}
          onChange={(e) => setLocalWaterLevel(e.target.value)}
          onBlur={commitWaterLevel}
          onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
        />
      </div>

      <div>
        <label>Use Domain Warp:</label>
        <input
          type="checkbox"
          checked={localUseWarp}
          onChange={(e) => setLocalUseWarp(e.target.checked)}
          onBlur={commitUseWarp}
        />
      </div>
      {localUseWarp && (
        <div>
          <label>Warp Strength:</label>
          <input
            type="text"
            value={localWarpStr}
            onChange={(e) => setLocalWarpStr(e.target.value)}
            onBlur={commitWarpStr}
            onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
          />
        </div>
      )}

      <div>
        <label>Seed:</label>
        <input
          type="text"
          value={localSeed}
          onChange={(e) => setLocalSeed(e.target.value)}
          onBlur={commitSeed}
          onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
        />
      </div>

      <div style={{ marginTop: 10 }}>
        <button onClick={setMountains}>Mountains</button>
        <button onClick={setValleys}>Valleys</button>
        <button onClick={setCanyons}>Canyons</button>
      </div>
    </div>
  );
}

function SmoothInspector({ node, onChangeNodeData }) {
  const { label, smoothFactor } = node.data;

  const [localFactor, setLocalFactor] = useState(String(smoothFactor));

  useEffect(() => {
    setLocalFactor(String(smoothFactor));
  }, [smoothFactor]);

  const commitFactor = useCallback(() => {
    let val = parseFloat(localFactor);
    if (isNaN(val)) val = 0.1;
    if (val < 0) val = 0;
    if (val > 1) val = 1;
    onChangeNodeData(node.id, { smoothFactor: val });
  }, [localFactor, onChangeNodeData, node.id]);

  return (
    <div style={{ padding: 10 }}>
      <h3>{label}</h3>
      <label>Smooth Factor (0 - 1):</label>
      <input
        type="text"
        value={localFactor}
        onChange={(e) => setLocalFactor(e.target.value)}
        onBlur={commitFactor}
        onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }}
      />
    </div>
  );
}

function OutputInspector({ node }) {
  return (
    <div style={{ padding: 10 }}>
      <h3>{node.data.label}</h3>
      <p>No parameters to adjust.</p>
    </div>
  );
}

function ParameterInspector({ node, onChangeNodeData }) {
  if (!node) {
    return <div style={{ padding: 10 }}>No node selected.</div>;
  }

  switch (node.type) {
    case 'planeNode':
      return <PlaneInspector node={node} onChangeNodeData={onChangeNodeData} />;
    case 'displacementNode':
      return <DisplacementInspector node={node} onChangeNodeData={onChangeNodeData} />;
    case 'advancedDisplacementNode':
      return <AdvancedDisplacementInspector node={node} onChangeNodeData={onChangeNodeData} />;
    case 'smoothNode':
      return <SmoothInspector node={node} onChangeNodeData={onChangeNodeData} />;
    case 'outputNode':
      return <OutputInspector node={node} />;
    default:
      return <div style={{ padding: 10 }}>No parameters available.</div>;
  }
}

/* ------------------------------------------------------------------
   7) Main App with 2 columns, left column splits vertically 60/40
------------------------------------------------------------------- */
function NodeEditorApp() {
  const initialNodes = [
    {
      id: 'plane1',
      type: 'planeNode',
      position: { x: 50, y: 50 },
      data: {
        label: 'Plane Node',
        width: 5,
        height: 5,
        widthSegments: 40,
        heightSegments: 40
      }
    },
    {
      id: 'advDisplace1',
      type: 'advancedDisplacementNode',
      position: { x: 300, y: 50 },
      data: {
        label: 'Advanced Displacement',
        amplitude: 1.0,
        frequency: 1.0,
        ridgedFactor: 0.0,
        waterLevel: 0.0,
        useDomainWarp: false,
        warpStrength: 0.5,
        seed: 12345
      }
    },
    {
      id: 'smooth1',
      type: 'smoothNode',
      position: { x: 550, y: 50 },
      data: {
        label: 'Smooth Node',
        smoothFactor: 0.2
      }
    },
    {
      id: 'output1',
      type: 'outputNode',
      position: { x: 800, y: 50 },
      data: {
        label: 'Output Node'
      }
    }
  ];

  const initialEdges = [
    { id: 'e1-2', source: 'plane1', target: 'advDisplace1', sourceHandle: 'geometryOut', targetHandle: 'geometryIn' },
    { id: 'e2-3', source: 'advDisplace1', target: 'smooth1', sourceHandle: 'geometryOut', targetHandle: 'geometryIn' },
    { id: 'e3-4', source: 'smooth1', target: 'output1', sourceHandle: 'geometryOut', targetHandle: 'geometryIn' }
  ];

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId),
    [nodes, selectedNodeId]
  );

  const onConnect = useCallback(
    (params) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const onEdgeDoubleClick = useCallback(
    (evt, edge) => {
      evt.stopPropagation();
      setEdges((eds) => eds.filter((e) => e.id !== edge.id));
    },
    [setEdges]
  );

  const handleNodesChange = useCallback(
    (changes) => {
      onNodesChange(changes);
    },
    [onNodesChange]
  );

  const onSelectionChange = useCallback(({ nodes: selNodes }) => {
    if (selNodes.length === 1) {
      setSelectedNodeId(selNodes[0].id);
    } else {
      setSelectedNodeId(null);
    }
  }, []);

  const handleChangeNodeData = useCallback((nodeId, newData) => {
    setNodes((prev) =>
      prev.map((n) => {
        if (n.id === nodeId) {
          return {
            ...n,
            data: {
              ...n.data,
              ...newData
            }
          };
        }
        return n;
      })
    );
  }, []);

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        display: 'grid',
        gridTemplateColumns: '1fr 1fr' // Left half & right half
      }}
    >
      {/* LEFT column: we do a 60/40 vertical split */}
      <div
        style={{
          display: 'grid',
          gridTemplateRows: '60% 40%', // top row 60% height, bottom row 40%
          height: '100%'
        }}
      >
        {/* TOP: React Flow */}
        <div style={{ borderBottom: '2px solid #222' }}>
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
            fitViewOptions={{ padding: 0.2 }}
            style={{ width: '100%', height: '100%' }}
          >
            <Controls />
            <Background variant="dots" gap={12} size={1} />
          </ReactFlow>
        </div>

        {/* BOTTOM: Parameter Inspector (scrollable) */}
        <div style={{ overflow: 'auto' }}>
          <ParameterInspector node={selectedNode} onChangeNodeData={handleChangeNodeData} />
        </div>
      </div>

      {/* RIGHT column: 3D Viewport */}
      <div>
        <Viewport nodes={nodes} edges={edges} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------
   8) Export
------------------------------------------------------------------- */
export default function App() {
  return (
    <ReactFlowProvider>
      <NodeEditorApp />
    </ReactFlowProvider>
  );
}
