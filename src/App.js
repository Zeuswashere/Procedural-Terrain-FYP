// Constants for camera, helpers, and shadow
const CAMERA_POSITION = [15, 15, 15];
const CAMERA_FOV = 50;
const GRID_HELPER_ARGS = [20, 20, '#444', '#222'];
const AXES_HELPER_ARGS = [5];
const SHADOW_MAP_SIZE = [2048, 2048];

import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Color } from 'three';
import SettingsPanel from './components/SettingsPanel';
import PresetPanel from './components/PresetPanel';
import { createImprovedNoise2D, createErosionKernel, generateTerrain } from './services/TerrainGeneratorService';
import { createTerrainMaterial, createWaterPlane } from './services/TerrainMaterialService';
import usePersistentState from './hooks/usePersistentState';
import Water from './components/Water';
import { generateScatterMask, generateScatterPoints } from './services/ScatterService';
import Tree from './components/Tree';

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

  // Scatter parameters
  scatterEnabled: false,
  scatterDensity: 0.2, // 0 (none) to 1 (max)
  scatterType: 'trees', // 'trees', 'rocks', 'grass', etc.
  scatterMaskThreshold: 0.5, // 0-1
  scatterSeed: 42,
  scatterOn: 'all', // 'all', 'mountain', 'valley', 'plain'
  scatterDebug: false, // Show scatter mask debug
  scatterPointRadius: 2, // Minimum grid distance between points
  scatterScale: 0.2, // Base scale for scattered objects
  scatterJitter: 0.4, // Max jitter in grid units
  scatterMaxSlopeDeg: 45, // Maximum allowed slope angle for scatter points (degrees)
};

function App() {
  const [params, setParams] = usePersistentState('terrainParams', defaultParams);

  // Helper to convert degrees to radians
  const toRad = deg => (deg * Math.PI) / 180;

  const noise2D = useMemo(() => createImprovedNoise2D(params.seed), [params.seed]);
  const erosionKernel = useMemo(() => createErosionKernel(params.erosionRadius), [params.erosionRadius]);
  const terrainGeometry = useMemo(() => generateTerrain(params, noise2D, erosionKernel), [params, noise2D, erosionKernel]);

  const terrainMaterial = useMemo(() => {
    return createTerrainMaterial({
      heightScale: params.heightScale,
      rockHeight: params.rockHeight,
      moistureScale: params.moistureScale,
      moistureNoiseScale: params.moistureNoiseScale,
      terrainBlendSharpness: params.terrainBlendSharpness,
      textureResolution: params.textureResolution || 1.0,
      gravelIntensity: params.gravelIntensity || 0.5,
      gravelScale: params.gravelScale || 12.0,
      sedimentCurvatureIntensity: params.sedimentCurvatureIntensity || 0.5
    });
  }, [
    params.heightScale,
    params.rockHeight,
    params.moistureScale,
    params.moistureNoiseScale,
    params.terrainBlendSharpness,
    params.textureResolution,
    params.gravelIntensity,
    params.gravelScale,
    params.sedimentCurvatureIntensity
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

  // --- SCATTER LOGIC ---
  const scatterData = useMemo(() => {
    if (!params.scatterEnabled || params.scatterType !== 'trees' || !terrainGeometry) return null;
    // Extract heightmap from geometry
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
    // Normalize heightmap to 0-1
    for (let i = 0; i < pos.count; i++) {
      heightmap[i] = (pos.getZ(i) - minH) / (maxH - minH || 1);
    }
    // Generate mask and points
    const mask = generateScatterMask(heightmap, width, height, {
      maskThreshold: params.scatterMaskThreshold,
      scatterOn: params.scatterOn
    });
    const points = generateScatterPoints(mask, width, height, {
      density: params.scatterDensity,
      seed: params.scatterSeed,
      pointRadius: params.scatterPointRadius,
      maxSlopeDeg: params.scatterMaxSlopeDeg,
      heightmap,
      terrainWidth: params.width,
      terrainHeight: params.height
    });
    return { points, width, height, minH, maxH, mask, heightmap };
  }, [params, terrainGeometry]);

  const handleParamChange = (key, value) => {
    setParams(prev => ({ ...prev, [key]: value }));
  };

  const handleReset = () => {
    setParams(defaultParams);
  };

  const handlePresetSelect = (presetParams) => {
    setParams(prev => ({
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
        <Canvas shadows camera={{ position: CAMERA_POSITION, fov: CAMERA_FOV }} localClippingEnabled={true}>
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
          <mesh geometry={terrainGeometry} rotation={[-Math.PI / 2, 0, 0]} material={terrainMaterial} />
          {waterPlane && <Water object={waterPlane} />}

          {/* Render scattered trees or debug mask */}
          {scatterData && !params.scatterDebug && scatterData.points.map((pt, i) => {
            // Convert grid (x, y) to world (x, y, z)
            const { width, height } = scatterData;
            // Deterministic random for jitter
            const rand = ((i * 9301 + params.scatterSeed * 49297) % 233280) / 233280;
            const rand2 = ((i * 12345 + params.scatterSeed * 67891) % 233280) / 233280;
            const jitterX = (rand - 0.5) * (1 / (width - 1)) * params.width * params.scatterJitter;
            const jitterY = (rand2 - 0.5) * (1 / (height - 1)) * params.height * params.scatterJitter;
            const x = (pt.x / (width - 1) - 0.5) * params.width + jitterX;
            const y = (pt.y / (height - 1) - 0.5) * params.height + jitterY;
            // Get height from geometry
            const idx = pt.y * width + pt.x;
            const posAttr = terrainGeometry.attributes.position;
            const z = posAttr.getZ(idx);
            const rotY = rand * Math.PI * 2;
            const scale = params.scatterScale * (0.8 + rand * 0.6);
            return (
              <Tree
                key={`tree-${i}`}
                position={[x, z, y]}
                rotation={[0, rotY, 0]}
                scale={[scale, scale, scale]}
              />
            );
          })}
          {scatterData && params.scatterDebug && scatterData.points && scatterData.width && scatterData.height && (
            // Show only the filtered scatter points as red spheres
            scatterData.points.map((pt, i) => {
              const { width, height } = scatterData;
              // Deterministic random for jitter
              const rand = ((i * 9301 + params.scatterSeed * 49297) % 233280) / 233280;
              const rand2 = ((i * 12345 + params.scatterSeed * 67891) % 233280) / 233280;
              const jitterX = (rand - 0.5) * (1 / (width - 1)) * params.width * params.scatterJitter;
              const jitterY = (rand2 - 0.5) * (1 / (height - 1)) * params.height * params.scatterJitter;
              const x = (pt.x / (width - 1) - 0.5) * params.width + jitterX;
              const y = (pt.y / (height - 1) - 0.5) * params.height + jitterY;
              const idx = pt.y * width + pt.x;
              const z = terrainGeometry.attributes.position.getZ(idx);
              return (
                <mesh key={`mask-dot-${i}`} position={[x, z, y]}>
                  <sphereGeometry args={[0.07, 8, 8]} />
                  <meshStandardMaterial color="red" />
                </mesh>
              );
            })
          )}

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