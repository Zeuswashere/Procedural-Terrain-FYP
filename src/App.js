// Constants for camera, helpers, and shadow
const CAMERA_POSITION = [15, 15, 15];
const CAMERA_FOV = 50;
const GRID_HELPER_ARGS = [20, 20, '#444', '#222'];
const AXES_HELPER_ARGS = [5];

import React, { useMemo, useEffect, useRef, useState } from 'react';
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
import ErosionSimulator from './services/ErosionSimulator';

// Default parameters
const defaultParams = {
  size: 10,
  meshResolution: 512,
  
  // Multi-layered noise parameters
  amplitude: 1.0, // Height Range
  octaves: 6,
  lacunarity: 2.0,
  gain: 0.5,
  seed: Math.random() * 1000,
  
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

  // Scatter layers (initially one layer for trees and one for grass)
  scatterLayers: [
    {
      id: 1,
      enabled: true,
      label: 'Trees',
      objectType: 'tree',
      scatterOn: 'all',
      density: 0.2,
      pointRadius: 2,
      scale: 0.2,
      jitter: 0.4,
      maxSlopeDeg: 45,
      maskThreshold: 0.5,
      seed: 42,
      debug: false,
      negativeAffinityType: '',
      negativeAffinityRadius: 0.4,
      maxPoints: 2000
    },
    {
      id: 2,
      enabled: true,
      label: 'Grass',
      objectType: 'grass',
      scatterOn: 'all',
      density: 1.0,
      pointRadius: 0.1,
      scale: 0.18,
      jitter: 0.2,
      maxSlopeDeg: 45,
      maskThreshold: 0.5,
      seed: 43,
      debug: false,
      negativeAffinityType: '',
      negativeAffinityRadius: 0.0,
      maxPoints: 2000
    }
  ]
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
  const [rawParams, setParams] = usePersistentState('terrainParams', defaultParams);
  const params = coerceNumericParams(rawParams);

  // Universal heightfield buffer and version
  const heightfieldRef = useRef(null); // Float32Array
  const [heightfieldVersion, setHeightfieldVersion] = useState(0); // For atomic/async updates
  const erosionSimRef = useRef(null);

  // Only terrain params (not erosion params) should trigger terrain regeneration
  const terrainGenParams = { ...params };
  delete terrainGenParams.erosionDroplets;
  delete terrainGenParams.erosionBatchSize;
  delete terrainGenParams.erosionInertia;
  delete terrainGenParams.erosionFriction;
  delete terrainGenParams.erosionSedimentCapacity;
  delete terrainGenParams.erosionDepositionRate;
  delete terrainGenParams.erosionEvaporationRate;
  delete terrainGenParams.erosionMinVolume;
  delete terrainGenParams.erosionInitialVolume;
  delete terrainGenParams.erosionInitialSpeed;
  delete terrainGenParams.erosionMaxDropletLifetime;
  delete terrainGenParams.erosionProgress;
  delete terrainGenParams.erosionRunning;
  delete terrainGenParams.onStartErosion;
  delete terrainGenParams.onStopErosion;

  const noise2D = useMemo(() => createImprovedNoise2D(terrainGenParams.seed), [terrainGenParams.seed]);
  const previewResolution = 512;
  const useExportRes = terrainGenParams.useExportResolution;
  const effectiveResolution = useExportRes ? (terrainGenParams.meshResolution || 4096) : (terrainGenParams.meshResolution || previewResolution);
  const { geometry, slopeMap, curvatureMap, flowMap } = useMemo(
    () => generateTerrain({ ...terrainGenParams, frequency: 0.15, meshResolution: effectiveResolution }, noise2D),
    [terrainGenParams, noise2D, effectiveResolution]
  );

  // When terrain is regenerated, reset the heightfield buffer
  useEffect(() => {
    const pos = geometry.attributes.position.array;
    const width = terrainGenParams.meshResolution + 1;
    const height = terrainGenParams.meshResolution + 1;
    const newHeightmap = new Float32Array(width * height);
    for (let i = 0; i < width * height; i++) {
      newHeightmap[i] = pos[i * 3 + 2];
    }
    heightfieldRef.current = newHeightmap;
    setHeightfieldVersion(v => v + 1);
    if (erosionSimRef.current) erosionSimRef.current = null;
  }, [geometry]);

  const [terrainMaterial, setTerrainMaterial] = React.useState(null);
  React.useEffect(() => {
    let cancelled = false;
    let oldMaterial = terrainMaterial;
    createTexturedTerrainMaterial({
      heightScale: terrainGenParams.heightScale,
      rockHeight: terrainGenParams.rockHeight,
      moistureScale: terrainGenParams.moistureScale,
      moistureNoiseScale: terrainGenParams.moistureNoiseScale,
      terrainBlendSharpness: terrainGenParams.terrainBlendSharpness,
      textureResolution: terrainGenParams.textureResolution || 1.0,
      gravelIntensity: terrainGenParams.gravelIntensity || 0.5,
      gravelScale: terrainGenParams.gravelScale || 12.0,
      sedimentCurvatureIntensity: terrainGenParams.sedimentCurvatureIntensity || 0.5,
      // For future UI-driven texture selection:
      albedoMapUrl: terrainGenParams.albedoMapUrl,
      normalMapUrl: terrainGenParams.normalMapUrl,
      roughnessMapUrl: terrainGenParams.roughnessMapUrl,
      displacementMapUrl: terrainGenParams.displacementMapUrl,
      // Texture adjustment params:
      textureScale: terrainGenParams.textureScale || 1.0,
      normalMapStrength: terrainGenParams.normalMapStrength || 1.0,
      displacementScale: terrainGenParams.displacementScale,
      roughnessMultiplier: terrainGenParams.roughnessMultiplier || 1.0,
      albedoIntensity: terrainGenParams.albedoIntensity || 0.6
    }).then(mat => {
      if (!cancelled) setTerrainMaterial(mat);
      if (oldMaterial && oldMaterial !== mat) oldMaterial.dispose();
    });
    return () => { cancelled = true; };
  }, [
    terrainGenParams.heightScale,
    terrainGenParams.rockHeight,
    terrainGenParams.moistureScale,
    terrainGenParams.moistureNoiseScale,
    terrainGenParams.terrainBlendSharpness,
    terrainGenParams.textureResolution,
    terrainGenParams.gravelIntensity,
    terrainGenParams.gravelScale,
    terrainGenParams.sedimentCurvatureIntensity,
    terrainGenParams.albedoMapUrl,
    terrainGenParams.normalMapUrl,
    terrainGenParams.roughnessMapUrl,
    terrainGenParams.displacementMapUrl,
    terrainGenParams.textureScale,
    terrainGenParams.normalMapStrength,
    terrainGenParams.displacementScale,
    terrainGenParams.roughnessMultiplier,
    terrainGenParams.albedoIntensity
  ]);

  const waterPlane = useMemo(() => {
    if (!terrainGenParams.enableWater) return null;
    return createWaterPlane(Math.max(terrainGenParams.size, terrainGenParams.size), {
      waterLevel: terrainGenParams.waterLevel,
      waterColor: '#00ffff',
      useLOD: false
    });
  }, [
    terrainGenParams.enableWater,
    terrainGenParams.size,
    terrainGenParams.waterLevel
  ]);

  // Multi-layer scatter logic
  const scatterLayerData = useMemo(() => {
    if (!geometry) return [];
    const pos = geometry.attributes.position;
    const width = terrainGenParams.meshResolution + 1;
    const height = terrainGenParams.meshResolution + 1;
    const heightmap = new Float32Array(width * height);
    let minH = Infinity, maxH = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const h = pos.getZ(i);
      if (h < minH) minH = h;
      if (h > maxH) maxH = h;
    }
    for (let i = 0; i < pos.count; i++) {
      heightmap[i] = (pos.getZ(i) - minH) / (maxH - minH || 1);
    }
    const scatterLayers = Array.isArray(terrainGenParams.scatterLayers) ? terrainGenParams.scatterLayers : [];
    // Gather points for all types for negative affinity
    const allTypePoints = {};
    scatterLayers.forEach(layer => {
      if (layer.enabled) {
        const mask = generateScatterMask(heightmap, width, height, {
          maskThreshold: layer.maskThreshold,
          scatterOn: layer.scatterOn
        });
        let points = generatePoissonScatterPoints(mask, width, height, {
          density: layer.density,
          seed: layer.seed,
          pointRadius: layer.pointRadius,
          maxSlopeDeg: layer.maxSlopeDeg,
          heightmap,
          terrainWidth: terrainGenParams.size,
          terrainHeight: terrainGenParams.size
        });
        points.forEach(pt => {
          const x = (pt.x / (width - 1) - 0.5) * terrainGenParams.size;
          const y = (pt.y / (height - 1) - 0.5) * terrainGenParams.size;
          const idx = pt.y * width + pt.x;
          const z = pos.getZ(idx);
          if (!allTypePoints[layer.objectType]) allTypePoints[layer.objectType] = [];
          allTypePoints[layer.objectType].push({ x, y, z });
        });
      }
    });
    // Helper for spatial grid key
    function gridKey(x, y, gridSize) {
      return `${Math.floor(x / gridSize)},${Math.floor(y / gridSize)}`;
    }
    return scatterLayers.filter(l => l.enabled).map(layer => {
      const mask = generateScatterMask(heightmap, width, height, {
        maskThreshold: layer.maskThreshold,
        scatterOn: layer.scatterOn
      });
      let points = generatePoissonScatterPoints(mask, width, height, {
        density: layer.density,
        seed: layer.seed,
        pointRadius: layer.pointRadius,
        maxSlopeDeg: layer.maxSlopeDeg,
        heightmap,
        terrainWidth: terrainGenParams.size,
        terrainHeight: terrainGenParams.size
      });
      points = limitPoints(points, layer.maxPoints || 2000);
      // Filter out points under water if water is enabled
      if (terrainGenParams.enableWater) {
        points = points.filter(pt => {
          const idx = pt.y * width + pt.x;
          const z = pos.getZ(idx);
          return z >= terrainGenParams.waterLevel;
        });
      }
      // Exclude points near negative affinity type (optimized with spatial grid)
      if (
        layer.negativeAffinityType &&
        allTypePoints[layer.negativeAffinityType] &&
        allTypePoints[layer.negativeAffinityType].length > 0 &&
        layer.negativeAffinityRadius > 0
      ) {
        const otherLayer = scatterLayers.find(l => l.objectType === layer.negativeAffinityType);
        const otherRadius = otherLayer ? otherLayer.pointRadius : 2;
        const exclusionRadius = otherRadius * layer.negativeAffinityRadius;
        // Build a spatial grid for the other type's points
        const gridSize = exclusionRadius * 2;
        const grid = new Map();
        for (const other of allTypePoints[layer.negativeAffinityType]) {
          const key = gridKey(other.x, other.y, gridSize);
          if (!grid.has(key)) grid.set(key, []);
          grid.get(key).push(other);
        }
        points = points.filter(pt => {
          const x = (pt.x / (width - 1) - 0.5) * terrainGenParams.size;
          const y = (pt.y / (height - 1) - 0.5) * terrainGenParams.size;
          const cx = Math.floor(x / gridSize);
          const cy = Math.floor(y / gridSize);
          // Check this cell and 8 neighbors
          for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
              const key = `${cx + dx},${cy + dy}`;
              const others = grid.get(key);
              if (others) {
                for (const other of others) {
                  const dx2 = x - other.x;
                  const dy2 = y - other.y;
                  if (dx2 * dx2 + dy2 * dy2 < exclusionRadius * exclusionRadius) {
                    return false;
                  }
                }
              }
            }
          }
          return true;
        });
      }
      return { layer, points, width, height, mask, heightmap };
    });
  }, [terrainGenParams, geometry]);

  const handleParamChange = (key, value) => {
    setParams(prev => ({ ...prev, [key]: value }));
  };

  const handleReset = () => {
    setParams(defaultParams);
  };

  const handlePresetSelect = (presetParams) => {
    setParams(prev => ({
      ...defaultParams, // ensures all keys are present
      ...prev,
      ...presetParams,
      // Preserve these values from current state
      size: prev.size,
      meshResolution: prev.meshResolution,
      seed: prev.seed
    }));
  };

  // Erosion state
  const [erosionProgress, setErosionProgress] = useState(undefined);
  const [erosionRunning, setErosionRunning] = useState(false);
  const erosionDroplets = terrainGenParams.erosionDroplets || 100000;
  const erosionBatchSize = terrainGenParams.erosionBatchSize || 1000;
  const erosionParams = {
    inertia: terrainGenParams.erosionInertia ?? 0.05,
    friction: terrainGenParams.erosionFriction ?? 0.02,
    sedimentCapacityFactor: terrainGenParams.erosionSedimentCapacity ?? 4,
    depositionRate: terrainGenParams.erosionDepositionRate ?? 0.3,
    evaporationRate: terrainGenParams.erosionEvaporationRate ?? 0.01,
    minVolume: terrainGenParams.erosionMinVolume ?? 0.01,
    initialVolume: terrainGenParams.erosionInitialVolume ?? 1.0,
    initialSpeed: terrainGenParams.erosionInitialSpeed ?? 1.0,
    maxDropletLifetime: terrainGenParams.erosionMaxDropletLifetime ?? 30
  };

  // Handler to stop erosion
  const handleStopErosion = React.useCallback(() => {
    if (erosionSimRef.current) {
      erosionSimRef.current.pause();
    }
    setErosionRunning(false);
    setHeightfieldVersion(v => v + 1); // Ensure mesh updates to latest buffer
  }, []);

  // Handler to start/resume erosion simulation (asynchronous batching)
  const handleStartErosion = React.useCallback(() => {
    if (!geometry) return;
    setErosionRunning(true);
    setErosionProgress(0);
    const pos = geometry.attributes.position.array;
    const width = terrainGenParams.meshResolution + 1;
    const height = terrainGenParams.meshResolution + 1;
    // Always start from the current buffer
    let heightMap = heightfieldRef.current ? new Float32Array(heightfieldRef.current) : new Float32Array(width * height);
    if (!heightfieldRef.current) {
      for (let i = 0; i < width * height; i++) heightMap[i] = pos[i * 3 + 2];
      heightfieldRef.current = heightMap;
    }
    erosionSimRef.current = new ErosionSimulator(width, height, heightMap, erosionParams);
    erosionSimRef.current.start(erosionDroplets, false);
    function runBatch() {
      if (!erosionSimRef.current || !erosionSimRef.current.dropletsActive) {
        // Write back to buffer
        heightfieldRef.current = new Float32Array(erosionSimRef.current.heightMap);
        setErosionRunning(false);
        setHeightfieldVersion(v => v + 1);
        return;
      }
      const sim = erosionSimRef.current;
      sim.stepDroplets(erosionBatchSize);
      // Write back to buffer
      heightfieldRef.current = new Float32Array(sim.heightMap);
      setHeightfieldVersion(v => v + 1);
      const aliveAfter = sim.droplets.filter(d => d.alive).length;
      const finished = sim.droplets.length - aliveAfter;
      setErosionProgress(finished / sim.droplets.length);
      if (aliveAfter > 0 && sim.dropletsActive) {
        setTimeout(runBatch, 0);
      } else {
        setErosionProgress(1);
        setErosionRunning(false);
        setHeightfieldVersion(v => v + 1);
      }
    }
    runBatch();
  }, [geometry, terrainGenParams.meshResolution, erosionDroplets, erosionBatchSize, erosionParams]);

  // Handler to reset erosion (restore to original terrain)
  const handleResetErosion = React.useCallback(() => {
    if (!geometry) return;
    const pos = geometry.attributes.position.array;
    const width = terrainGenParams.meshResolution + 1;
    const height = terrainGenParams.meshResolution + 1;
    // Reset to original mesh heights
    for (let i = 0; i < width * height; i++) {
      pos[i * 3 + 2] = geometry.attributes.position.getZ(i);
    }
    // Copy to buffer
    const newHeightmap = new Float32Array(width * height);
    for (let i = 0; i < width * height; i++) {
      newHeightmap[i] = pos[i * 3 + 2];
    }
    heightfieldRef.current = newHeightmap;
    setHeightfieldVersion(v => v + 1);
    setErosionProgress(undefined);
    setErosionRunning(false);
    if (erosionSimRef.current) {
      erosionSimRef.current = null;
    }
  }, [geometry, terrainGenParams.meshResolution]);

  // Always update mesh from the universal buffer when version changes
  useEffect(() => {
    if (!geometry || !heightfieldRef.current) return;
    const pos = geometry.attributes.position.array;
    const width = terrainGenParams.meshResolution + 1;
    const height = terrainGenParams.meshResolution + 1;
    for (let i = 0; i < width * height; i++) {
      pos[i * 3 + 2] = heightfieldRef.current[i];
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
  }, [heightfieldVersion, geometry, terrainGenParams.meshResolution]);

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', backgroundColor: '#1e1e1e', color: '#ffffff' }}>
      <SettingsPanel 
        params={{
          ...params,
          erosionProgress,
          erosionRunning,
          onStartErosion: erosionRunning ? undefined : handleStartErosion,
          onStopErosion: erosionRunning ? handleStopErosion : undefined,
          onResetErosion: handleResetErosion,
        }}
        onParamChange={handleParamChange} 
        onReset={handleReset}
      />
      <PresetPanel onSelectPreset={handlePresetSelect} />
      
      <div style={{ flex: 1, position: 'relative' }}>
        <Canvas shadows camera={{ position: CAMERA_POSITION, fov: CAMERA_FOV }}>
          {/* eslint-disable-next-line react/no-unknown-property */}
          {terrainMaterial && (
            <mesh
              key={terrainMaterial.uuid}
              geometry={geometry}
              material={terrainMaterial}
              vertexColors={true}
              rotation={[-Math.PI / 2, 0, 0]}
            />
          )}
          {waterPlane && <Water object={waterPlane} />}

          {/* Render all scatter layers */}
          {scatterLayerData.map(({ layer, points, width, height }, layerIdx) => {
            if (layer.debug) {
              return points.map((pt, i) => {
                const rand = ((i * 9301 + layer.seed * 49297) % 233280) / 233280;
                const rand2 = ((i * 12345 + layer.seed * 67891) % 233280) / 233280;
                const jitterX = (rand - 0.5) * (1 / (width - 1)) * terrainGenParams.size * layer.jitter;
                const jitterY = (rand2 - 0.5) * (1 / (height - 1)) * terrainGenParams.size * layer.jitter;
                const x = (pt.x / (width - 1) - 0.5) * terrainGenParams.size + jitterX;
                const y = (pt.y / (height - 1) - 0.5) * terrainGenParams.size + jitterY;
                const idx = pt.y * width + pt.x;
                const z = geometry.attributes.position.getZ(idx);
                return (
                  <mesh key={`mask-dot-${layerIdx}-${i}`} position={[x, z, y]}>
                    <sphereGeometry args={[0.07, 8, 8]} />
                    <meshStandardMaterial color="red" />
                  </mesh>
                );
              });
            }
            // Billboard tree scatter
            if (layer.objectType === 'tree') {
              // Use instanced rendering for all billboard trees
              return (
                <InstancedBillboardTrees
                  key={`instanced-billboard-trees-${layerIdx}`}
                  points={points}
                  getZ={(x, y) => geometry.attributes.position.getZ(y * width + x)}
                  width={width}
                  height={height}
                  layer={layer}
                  params={terrainGenParams}
                  textureUrl={'/tree.png'}
                />
              );
            }
            // Instanced grass clumps scatter
            if (layer.objectType === 'grass') {
              return (
                <InstancedGrassClumps
                  key={`instanced-grass-clumps-${layerIdx}`}
                  points={points}
                  getZ={(x, y) => geometry.attributes.position.getZ(y * width + x)}
                  width={width}
                  height={height}
                  layer={layer}
                  params={terrainGenParams}
                  useSimpleMesh={true}
                />
              );
            }
            // Otherwise, render as individual objects
            const ObjectComponent = OBJECT_COMPONENTS[layer.objectType] || BillboardTree;
            return points.map((pt, i) => {
              const rand = ((i * 9301 + layer.seed * 49297) % 233280) / 233280;
              const rand2 = ((i * 12345 + layer.seed * 67891) % 233280) / 233280;
              const jitterX = (rand - 0.5) * (1 / (width - 1)) * terrainGenParams.size * layer.jitter;
              const jitterY = (rand2 - 0.5) * (1 / (height - 1)) * terrainGenParams.size * layer.jitter;
              const x = (pt.x / (width - 1) - 0.5) * terrainGenParams.size + jitterX;
              const y = (pt.y / (height - 1) - 0.5) * terrainGenParams.size + jitterY;
              const idx = pt.y * width + pt.x;
              const z = geometry.attributes.position.getZ(idx);
              const rotY = rand * Math.PI * 2;
              const scale = layer.scale * (0.8 + rand * 0.6);
              return (
                <ObjectComponent
                  key={`scatter-${layerIdx}-${i}`}
                  position={[x, z, y]}
                  rotation={[0, rotY, 0]}
                  scale={[scale, scale, scale]}
                  seed={layer.seed + i}
                />
              );
            });
          })}

          {/* eslint-disable-next-line react/no-unknown-property */}
          <gridHelper args={GRID_HELPER_ARGS} />
          {/* eslint-disable-next-line react/no-unknown-property */}
          <axesHelper args={AXES_HELPER_ARGS} />
          <OrbitControls enableZoom enableRotate enablePan />
        </Canvas>
      </div>
    </div>
  );
}

export default App;