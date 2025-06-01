// Constants for camera, helpers, and shadow
const CAMERA_POSITION = [15, 15, 15];
const CAMERA_FOV = 50;
const GRID_HELPER_ARGS = [20, 20, '#444', '#222'];
const AXES_HELPER_ARGS = [5];

import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import SettingsPanel from './components/SettingsPanel';
import PresetPanel from './components/PresetPanel';
import { createImprovedNoise2D, generateTerrain } from './services/TerrainGeneratorService';
import { createTexturedTerrainMaterial, createWaterPlane } from './services/TerrainMaterialService';
import usePersistentState from './hooks/usePersistentState';
import Water from './components/Water';
import { generateScatterMask, generatePoissonScatterPoints } from './services/ScatterService';
import BillboardTree, { InstancedBillboardTrees } from './components/BillboardTree';
import InstancedGrassClumps from './components/InstancedGrassClumps';
import * as THREE from 'three';
import ErosionWorkerService from './services/ErosionWorkerService';

// Default parameters
const defaultParams = {
  size: 10,
  meshResolution: 128,
  
  // Multi-layered noise parameters
  amplitude: 1.0, // Height Range
  octaves: 6,
  lacunarity: 2.0,
  gain: 0.5,
  seed: Math.random() * 1000,
  
  // Worley noise parameters
  worleyPoints: 256,
  worleySeed: Math.random() * 1000,
  worleyWeight: 0.5,
  worleyDimension: 2,
  
  // Ridged noise
  ridged: false,
  ridgedOffset: 0.5,
  
  // Domain warping
  useDomainWarp: true,
  warpType: 'fractal',
  warpStrength: 0.5,
  warpFrequency: 0.02,
  warpIterations: 3,
  
  // Water
  waterLevel: 0.0,
  
  // Smoothing
  applySmoothing: false,
  smoothIterations: 1,
  smoothFactor: 0.5,
  
  // Procedural texturing
  heightScale: 0.5,
  rockHeight: 0.6,
  moistureScale: 0.8,
  moistureNoiseScale: 0.05,
  terrainBlendSharpness: 1.5,
  
  // Water parameters
  enableWater: false,
  
  // Texture resolution
  textureResolution: 1.0,
  
  // Enhanced texturing
  gravelIntensity: 0.5,
  gravelScale: 12.0,
  sedimentCurvatureIntensity: 0.5,

  // Texture maps and advanced texturing
  albedoMapUrl: '',
  normalMapUrl: '',
  roughnessMapUrl: '',
  displacementMapUrl: '',
  textureScale: 20.0,
  normalMapStrength: 1.0,
  displacementScale: 0.02,
  roughnessMultiplier: 1.0,
  albedoIntensity: 0.6,

  // Empty scatter layers by default
  scatterLayers: []
};

// Placeholder components for Rock and Grass
const Rock = ({ position, rotation, scale }) => (
  <mesh position={position} rotation={rotation} scale={scale} castShadow>
    <dodecahedronGeometry args={[0.18, 0]} />
    <meshStandardMaterial color="#888" />
  </mesh>
);
const Grass = ({ position, rotation, scale }) => (
  <mesh position={position} rotation={rotation} scale={scale} castShadow>
    <cylinderGeometry args={[0.05, 0.05, 0.3, 6]} />
    <meshStandardMaterial color="#3a5" />
  </mesh>
);

const OBJECT_COMPONENTS = {
  tree: BillboardTree,
  rock: Rock,
  grass: Grass
};

// Helper to limit points
function limitPoints(points, maxPoints) {
  if (!maxPoints || points.length <= maxPoints) return points;
  // Uniformly sample maxPoints from points
  const step = points.length / maxPoints;
  const result = [];
  for (let i = 0; i < maxPoints; i++) {
    result.push(points[Math.floor(i * step)]);
  }
  return result;
}

// Helper to coerce numeric params to numbers
function coerceNumericParams(params) {
  const numericKeys = [
    'size', 'meshResolution',
    'amplitude', 'octaves', 'lacunarity', 'gain',
    'ridgedOffset', 'warpStrength', 'warpFrequency', 'warpIterations',
    'waterLevel',
    'smoothIterations', 'smoothFactor',
    'heightScale', 'rockHeight', 'terrainBlendSharpness', 'moistureScale', 'moistureNoiseScale',
    'textureResolution', 'gravelIntensity', 'gravelScale', 'sedimentCurvatureIntensity'
  ];
  const out = { ...params };
  for (const key of numericKeys) {
    if (typeof out[key] === 'string') out[key] = +out[key];
  }
  // Also coerce scatterLayers numeric fields
  if (Array.isArray(out.scatterLayers)) {
    out.scatterLayers = out.scatterLayers.map(layer => {
      const layerNumeric = [
        'density', 'pointRadius', 'scale', 'jitter', 'maxSlopeDeg', 'maskThreshold', 'seed', 'maxPoints'
      ];
      const l = { ...layer };
      for (const k of layerNumeric) {
        if (typeof l[k] === 'string') l[k] = +l[k];
      }
      return l;
    });
  }
  if (out.sedimentCurvatureIntensity === undefined) out.sedimentCurvatureIntensity = 0.5;
  return out;
}

function App() {
  // State for parameters
  const [rawParams, setParams] = usePersistentState('terrainParams', defaultParams);
  const params = coerceNumericParams(rawParams);
  // Ref for the 2D heightmap canvas
  const canvasRef = useRef(null);
  // Erosion state and refs
  const [erosionRunning, setErosionRunning] = useState(false);
  const [erosionProgress, setErosionProgress] = useState(undefined);
  const erosionWorkerRef = useRef(null);
  const heightMapRef = useRef({ hm: null, width: 0, height: 0, minH: 0, maxH: 0, original: null });
  // Handler to generate and render a 2D heightmap
  const handleGenerateHeightmap = useCallback(() => {
    const noise2D = createImprovedNoise2D(params.seed);
    const previewResolution = 512;
    const resolution = params.useExportResolution ? params.meshResolution : previewResolution;
    const { geometry } = generateTerrain({ ...params, frequency: 0.15, meshResolution: resolution }, noise2D);
    const positions = geometry.attributes.position.array;
    const width = resolution + 1;
    const height = resolution + 1;
    // Build heightmap array and find min/max
    let minH = Infinity, maxH = -Infinity;
    const hm = new Float32Array(width * height);
    for (let i = 0; i < width * height; i++) {
      const h = positions[i * 3 + 2];
      hm[i] = h;
      if (h < minH) minH = h;
      if (h > maxH) maxH = h;
    }
    // Store raw heightmap and stats for erosion
    const original = new Float32Array(hm);
    heightMapRef.current = { hm, width, height, minH, maxH, original };
    // Draw to canvas
    const canvas = canvasRef.current;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(width, height);
    for (let i = 0; i < width * height; i++) {
      const normalized = Math.floor(((hm[i] - minH) / (maxH - minH || 1)) * 255);
      img.data[4 * i] = normalized;
      img.data[4 * i + 1] = normalized;
      img.data[4 * i + 2] = normalized;
      img.data[4 * i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, [params]);
  
  // Erosion simulation parameters and handlers
  const erosionDroplets = params.erosionDroplets || 100000;
  const erosionBatchSize = params.erosionBatchSize || 1000;
  const erosionParams = {
    inertia: params.erosionInertia ?? 0.05,
    friction: params.erosionFriction ?? 0.02,
    sedimentCapacityFactor: params.erosionSedimentCapacity ?? 4,
    depositionRate: params.erosionDepositionRate ?? 0.3,
    evaporationRate: params.erosionEvaporationRate ?? 0.01,
    minVolume: params.erosionMinVolume ?? 0.01,
    initialVolume: params.erosionInitialVolume ?? 1.0,
    initialSpeed: params.erosionInitialSpeed ?? 1.0,
    maxDropletLifetime: params.erosionMaxDropletLifetime ?? 30
  };
  const handleStartErosion = useCallback(() => {
    const { width, height, original } = heightMapRef.current;
    if (!original) return;
    const worker = new ErosionWorkerService();
    erosionWorkerRef.current = worker;
    setErosionRunning(true);
    setErosionProgress(0);
    worker.init(width, height, original, erosionParams, erosionDroplets).then(() => {
      function runBatch() {
        worker.step(erosionBatchSize).then(({ alive, heightMap }) => {
          let newMin = Infinity, newMax = -Infinity;
          for (const v of heightMap) { if (v < newMin) newMin = v; if (v > newMax) newMax = v; }
          heightMapRef.current.hm = heightMap;
          heightMapRef.current.minH = newMin;
          heightMapRef.current.maxH = newMax;
          const ctx = canvasRef.current.getContext('2d');
          const img2 = ctx.createImageData(width, height);
          for (let i = 0; i < width * height; i++) {
            const norm = Math.floor(((heightMap[i] - newMin) / (newMax - newMin || 1)) * 255);
            img2.data[4 * i] = norm;
            img2.data[4 * i + 1] = norm;
            img2.data[4 * i + 2] = norm;
            img2.data[4 * i + 3] = 255;
          }
          ctx.putImageData(img2, 0, 0);
          setErosionProgress((erosionDroplets - alive) / erosionDroplets);
          if (alive) setTimeout(runBatch, 0);
          else setErosionRunning(false);
        });
      }
      runBatch();
    });
  }, [erosionBatchSize, erosionDroplets, erosionParams]);
  const handleStopErosion = useCallback(() => {
    if (erosionWorkerRef.current) erosionWorkerRef.current.pause();
    setErosionRunning(false);
  }, []);
  const handleResetErosion = useCallback(() => {
    const orig = heightMapRef.current.original;
    if (!orig) return;
    if (erosionWorkerRef.current) {
      erosionWorkerRef.current.reset(orig).then(() => {
        const { width, height } = heightMapRef.current;
        let minH2 = Infinity, maxH2 = -Infinity;
        for (const v of orig) { if (v < minH2) minH2 = v; if (v > maxH2) maxH2 = v; }
        heightMapRef.current.hm = new Float32Array(orig);
        heightMapRef.current.minH = minH2;
        heightMapRef.current.maxH = maxH2;
        const ctx = canvasRef.current.getContext('2d');
        const img3 = ctx.createImageData(width, height);
        for (let i = 0; i < width * height; i++) {
          const norm = Math.floor(((orig[i] - minH2) / (maxH2 - minH2 || 1)) * 255);
          img3.data[4 * i] = norm;
          img3.data[4 * i + 1] = norm;
          img3.data[4 * i + 2] = norm;
          img3.data[4 * i + 3] = 255;
        }
        ctx.putImageData(img3, 0, 0);
        setErosionRunning(false);
        setErosionProgress(undefined);
      });
    }
  }, []);

  // 2D/3D view toggle and zoom/pan setup
  const [show3DView, setShow3DView] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const panStartRef = useRef({ x: 0, y: 0 });
  const isPanningRef = useRef(false);
  const handleWheel = useCallback(e => { e.preventDefault(); const delta = -e.deltaY / 500; setZoom(z => Math.min(Math.max(z * (1 + delta), 0.1), 10)); }, []);
  const handleMouseDown = useCallback(e => { isPanningRef.current = true; panStartRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y }; }, [pan]);
  const handleMouseMove = useCallback(e => { if (isPanningRef.current) { setPan({ x: e.clientX - panStartRef.current.x, y: e.clientY - panStartRef.current.y }); } }, []);
  const handleMouseUp = useCallback(() => { isPanningRef.current = false; }, []);
  // 3D view data computation
  const noise2D_3d = useMemo(() => createImprovedNoise2D(params.seed), [params.seed]);
  const previewRes3d = 512;
  const effRes3d = params.useExportResolution ? params.meshResolution : previewRes3d;
  const { geometry, slopeMap, curvatureMap, flowMap } = useMemo(
    () => generateTerrain({ ...params, frequency: 0.15, meshResolution: effRes3d }, noise2D_3d),
    [params, noise2D_3d, effRes3d]
  );
  const [terrainMaterial, setTerrainMaterial] = useState(null);
  useEffect(() => {
    let cancelled = false;
    createTexturedTerrainMaterial({
      heightScale: params.heightScale,
      rockHeight: params.rockHeight,
      moistureScale: params.moistureScale,
      moistureNoiseScale: params.moistureNoiseScale,
      terrainBlendSharpness: params.terrainBlendSharpness,
      textureResolution: params.textureResolution,
      gravelIntensity: params.gravelIntensity,
      gravelScale: params.gravelScale,
      sedimentCurvatureIntensity: params.sedimentCurvatureIntensity,
      albedoMapUrl: params.albedoMapUrl,
      normalMapUrl: params.normalMapUrl,
      roughnessMapUrl: params.roughnessMapUrl,
      displacementMapUrl: params.displacementMapUrl,
      textureScale: params.textureScale,
      normalMapStrength: params.normalMapStrength,
      displacementScale: params.displacementScale,
      roughnessMultiplier: params.roughnessMultiplier,
      albedoIntensity: params.albedoIntensity
    }).then(mat => { if (!cancelled) setTerrainMaterial(mat); });
    return () => { cancelled = true; };
  }, [
    params.heightScale, params.rockHeight, params.moistureScale, params.moistureNoiseScale,
    params.terrainBlendSharpness, params.textureResolution, params.gravelIntensity,
    params.gravelScale, params.sedimentCurvatureIntensity, params.albedoMapUrl, params.normalMapUrl,
    params.roughnessMapUrl, params.displacementMapUrl, params.textureScale, params.normalMapStrength,
    params.displacementScale, params.roughnessMultiplier, params.albedoIntensity
  ]);
  const waterPlane = useMemo(() => {
    if (!params.enableWater) return null;
    return createWaterPlane(Math.max(params.size, params.size), {
      waterLevel: params.waterLevel,
      waterColor: '#00ffff',
      useLOD: false
    });
  }, [params.enableWater, params.size, params.waterLevel]);

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', backgroundColor: '#1e1e1e' }}>
      <SettingsPanel
        params={{
          ...params,
          erosionRunning,
          erosionProgress,
          onStartErosion: !erosionRunning ? handleStartErosion : undefined,
          onStopErosion: erosionRunning ? handleStopErosion : undefined,
          onResetErosion: handleResetErosion
        }}
        onParamChange={(key, value) => setParams(prev => ({ ...prev, [key]: value }))}
        onReset={() => setParams(defaultParams)}
      />
      <div style={{ flex: 1, padding: '20px', backgroundColor: '#222' }}>
        {/* Web worker loading bar */}
        <div style={{ height: '6px', background: '#333', marginBottom: '10px' }}>
          {erosionRunning && (
            <div style={{ width: `${erosionProgress * 100}%`, height: '100%', background: '#6ec1e4', transition: 'width 0.2s' }} />
          )}
        </div>
        {/* View controls */}
        <div style={{ marginBottom: '10px' }}>
          {!show3DView && (
            <button onClick={handleGenerateHeightmap} style={{ marginRight: '10px' }}>
              Generate Heightmap
            </button>
          )}
          <button onClick={() => setShow3DView(v => !v)}>
            {show3DView ? '2D View' : '3D View'}
          </button>
        </div>
        {/* Display area */}
        <div
          style={{ width: '100%', height: 'calc(100% - 60px)', overflow: 'hidden', position: 'relative' }}
          onWheel={!show3DView ? handleWheel : undefined}
          onMouseDown={!show3DView ? handleMouseDown : undefined}
          onMouseMove={!show3DView ? handleMouseMove : undefined}
          onMouseUp={!show3DView ? handleMouseUp : undefined}
          onMouseLeave={!show3DView ? handleMouseUp : undefined}
        >
          {show3DView ? (
            <Canvas shadows camera={{ position: CAMERA_POSITION, fov: CAMERA_FOV }} style={{ width: '100%', height: '100%' }}>
              {terrainMaterial && (
                <mesh
                  geometry={geometry}
                  material={terrainMaterial}
                  vertexColors
                  rotation={[-Math.PI / 2, 0, 0]}
                />
              )}
              {waterPlane && <Water object={waterPlane} />}
              <gridHelper args={GRID_HELPER_ARGS} />
              <axesHelper args={AXES_HELPER_ARGS} />
              <OrbitControls enableZoom enableRotate enablePan />
            </Canvas>
          ) : (
            <canvas
              ref={canvasRef}
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: '0 0',
                cursor: isPanningRef.current ? 'grabbing' : 'grab',
                width: '100%',
                height: '100%'
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default App;