// Constants for camera, helpers, and shadow
const CAMERA_POSITION = [15, 15, 15];
const CAMERA_FOV = 50;
const GRID_HELPER_ARGS = [20, 20, '#444', '#222'];
const AXES_HELPER_ARGS = [5];
const SHADOW_MAP_SIZE = [2048, 2048];

import React, { useMemo, useRef, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Object3D } from 'three';
import SettingsPanel from './components/SettingsPanel';
import PresetPanel from './components/PresetPanel';
import { createImprovedNoise2D, createErosionKernel, generateTerrain } from './services/TerrainGeneratorService';
import { createTexturedTerrainMaterial, createWaterPlane } from './services/TerrainMaterialService';
import usePersistentState from './hooks/usePersistentState';
import Water from './components/Water';
import { generateScatterMask, generatePoissonScatterPoints } from './services/ScatterService';
import BillboardTree, { InstancedBillboardTrees } from './components/BillboardTree';
import InstancedGrassClumps from './components/InstancedGrassClumps';

// Default parameters
const defaultParams = {
  // Base terrain parameters
  width: 10,
  height: 10,
  widthSegments: 200,
  heightSegments: 200,
  
  // Multi-layered noise parameters
  amplitude: 100,
  frequency: 0.01,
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
  
  // Progressive erosion
  waterLevel: 0.0,
  applyErosion: false,
  erosionType: 'thermal',
  erosionIterations: 2000,
  erosionFactor: 0.2,
  erosionRadius: 2,
  
  // Smoothing
  applySmoothing: false,
  smoothIterations: 1,
  smoothFactor: 0.5,
  
  // Lighting
  sunIntensity: 1.0,
  sunElevation: 45,
  sunAzimuth: 45,
  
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
  
  // Enhanced erosion parameters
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
    'width', 'height', 'widthSegments', 'heightSegments',
    'amplitude', 'frequency', 'octaves', 'lacunarity', 'gain',
    'ridgedOffset', 'warpStrength', 'warpFrequency', 'warpIterations',
    'waterLevel', 'erosionIterations', 'erosionFactor', 'erosionRadius',
    'smoothIterations', 'smoothFactor', 'sunIntensity', 'sunElevation', 'sunAzimuth',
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

  // Helper to convert degrees to radians
  const toRad = deg => (deg * Math.PI) / 180;

  const noise2D = useMemo(() => createImprovedNoise2D(params.seed), [params.seed]);
  const erosionKernel = useMemo(() => createErosionKernel(params.erosionRadius), [params.erosionRadius]);
  const terrainGeometry = useMemo(() => generateTerrain(params, noise2D, erosionKernel), [params, noise2D, erosionKernel]);

  const [terrainMaterial, setTerrainMaterial] = React.useState(null);
  React.useEffect(() => {
    let cancelled = false;
    let oldMaterial = terrainMaterial;
    createTexturedTerrainMaterial({
      heightScale: params.heightScale,
      rockHeight: params.rockHeight,
      moistureScale: params.moistureScale,
      moistureNoiseScale: params.moistureNoiseScale,
      terrainBlendSharpness: params.terrainBlendSharpness,
      textureResolution: params.textureResolution || 1.0,
      gravelIntensity: params.gravelIntensity || 0.5,
      gravelScale: params.gravelScale || 12.0,
      sedimentCurvatureIntensity: params.sedimentCurvatureIntensity || 0.5,
      // For future UI-driven texture selection:
      albedoMapUrl: params.albedoMapUrl,
      normalMapUrl: params.normalMapUrl,
      roughnessMapUrl: params.roughnessMapUrl,
      displacementMapUrl: params.displacementMapUrl,
      // Texture adjustment params:
      textureScale: params.textureScale || 1.0,
      normalMapStrength: params.normalMapStrength || 1.0,
      displacementScale: params.displacementScale,
      roughnessMultiplier: params.roughnessMultiplier || 1.0,
      albedoIntensity: params.albedoIntensity || 0.6
    }).then(mat => {
      if (!cancelled) setTerrainMaterial(mat);
      if (oldMaterial && oldMaterial !== mat) oldMaterial.dispose();
    });
    return () => { cancelled = true; };
  }, [
    params.heightScale,
    params.rockHeight,
    params.moistureScale,
    params.moistureNoiseScale,
    params.terrainBlendSharpness,
    params.textureResolution,
    params.gravelIntensity,
    params.gravelScale,
    params.sedimentCurvatureIntensity,
    params.albedoMapUrl,
    params.normalMapUrl,
    params.roughnessMapUrl,
    params.displacementMapUrl,
    params.textureScale,
    params.normalMapStrength,
    params.displacementScale,
    params.roughnessMultiplier,
    params.albedoIntensity
  ]);

  const waterPlane = useMemo(() => {
    if (!params.enableWater) return null;
    return createWaterPlane(Math.max(params.width, params.height), {
      waterLevel: params.waterLevel,
      waterColor: '#00ffff',
      useLOD: false
    });
  }, [
    params.enableWater,
    params.width,
    params.height,
    params.waterLevel
  ]);

  // Multi-layer scatter logic
  const scatterLayerData = useMemo(() => {
    if (!terrainGeometry) return [];
    const pos = terrainGeometry.attributes.position;
    const width = params.widthSegments + 1;
    const height = params.heightSegments + 1;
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
    const scatterLayers = Array.isArray(params.scatterLayers) ? params.scatterLayers : [];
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
          terrainWidth: params.width,
          terrainHeight: params.height
        });
        points.forEach(pt => {
          const x = (pt.x / (width - 1) - 0.5) * params.width;
          const y = (pt.y / (height - 1) - 0.5) * params.height;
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
        terrainWidth: params.width,
        terrainHeight: params.height
      });
      points = limitPoints(points, layer.maxPoints || 2000);
      // Filter out points under water if water is enabled
      if (params.enableWater) {
        points = points.filter(pt => {
          const idx = pt.y * width + pt.x;
          const z = pos.getZ(idx);
          return z >= params.waterLevel;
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
          const x = (pt.x / (width - 1) - 0.5) * params.width;
          const y = (pt.y / (height - 1) - 0.5) * params.height;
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
  }, [params, terrainGeometry]);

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
      width: prev.width,
      height: prev.height,
      widthSegments: prev.widthSegments,
      heightSegments: prev.heightSegments,
      seed: prev.seed,
      sunIntensity: prev.sunIntensity,
      sunElevation: prev.sunElevation,
      sunAzimuth: prev.sunAzimuth
    }));
  };

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', backgroundColor: '#1e1e1e', color: '#ffffff' }}>
      <SettingsPanel 
        params={params} 
        onParamChange={handleParamChange} 
        onReset={handleReset}
      />
      <PresetPanel onSelectPreset={handlePresetSelect} />
      
      <div style={{ flex: 1, position: 'relative' }}>
        <Canvas shadows camera={{ position: CAMERA_POSITION, fov: CAMERA_FOV }}>
          <ambientLight intensity={params.sunIntensity * 0.2} />
          <directionalLight
            intensity={params.sunIntensity}
            position={[
              Math.cos(toRad(params.sunAzimuth)) * Math.cos(toRad(params.sunElevation)),
              Math.sin(toRad(params.sunElevation)),
              Math.sin(toRad(params.sunAzimuth)) * Math.cos(toRad(params.sunElevation))
            ]}
            castShadow
            shadowMapSize={SHADOW_MAP_SIZE}
          />

          {/* eslint-disable-next-line react/no-unknown-property */}
          {terrainMaterial && (
            <mesh
              key={terrainMaterial.uuid}
              geometry={terrainGeometry}
              material={terrainMaterial}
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
                const jitterX = (rand - 0.5) * (1 / (width - 1)) * params.width * layer.jitter;
                const jitterY = (rand2 - 0.5) * (1 / (height - 1)) * params.height * layer.jitter;
                const x = (pt.x / (width - 1) - 0.5) * params.width + jitterX;
                const y = (pt.y / (height - 1) - 0.5) * params.height + jitterY;
                const idx = pt.y * width + pt.x;
                const z = terrainGeometry.attributes.position.getZ(idx);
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
                  getZ={(x, y) => terrainGeometry.attributes.position.getZ(y * width + x)}
                  width={width}
                  height={height}
                  layer={layer}
                  params={params}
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
                  getZ={(x, y) => terrainGeometry.attributes.position.getZ(y * width + x)}
                  width={width}
                  height={height}
                  layer={layer}
                  params={params}
                  useSimpleMesh={true}
                />
              );
            }
            // Otherwise, render as individual objects
            const ObjectComponent = OBJECT_COMPONENTS[layer.objectType] || BillboardTree;
            return points.map((pt, i) => {
              const rand = ((i * 9301 + layer.seed * 49297) % 233280) / 233280;
              const rand2 = ((i * 12345 + layer.seed * 67891) % 233280) / 233280;
              const jitterX = (rand - 0.5) * (1 / (width - 1)) * params.width * layer.jitter;
              const jitterY = (rand2 - 0.5) * (1 / (height - 1)) * params.height * layer.jitter;
              const x = (pt.x / (width - 1) - 0.5) * params.width + jitterX;
              const y = (pt.y / (height - 1) - 0.5) * params.height + jitterY;
              const idx = pt.y * width + pt.x;
              const z = terrainGeometry.attributes.position.getZ(idx);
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