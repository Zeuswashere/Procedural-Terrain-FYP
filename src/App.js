import React, { useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import SettingsPanel from './components/SettingsPanel';
import PresetPanel from './components/PresetPanel';
import { createImprovedNoise2D, createErosionKernel, generateTerrain } from './services/TerrainGeneratorService';
import { createTerrainMaterial } from './services/TerrainMaterialService';
import usePersistentState from './hooks/usePersistentState';

// Default parameters
const defaultParams = {
  // Base terrain parameters
  width: 1000,
  height: 1000,
  segments: 100,
  
  // Multi-layered noise parameters
  amplitude: 100,
  frequency: 0.01,
  octaves: 6,
  lacunarity: 2.0,
  gain: 0.5,
  seed: Math.random() * 1000,
  
  // Ridge formation
  useRidges: false,
  ridgeScale: 0.02,
  ridgeSharpness: 2.0,
  
  // FBM modifications
  useFBM: true,
  fbmScale: 0.02,
  fbmOctaves: 4,
  
  // Progressive erosion
  waterLevel: 0.0,
  applyErosion: false,
  erosionType: 'thermal',
  erosionIterations: 1000,
  erosionFactor: 0.1,
  erosionRadius: 1,
  
  // Smoothing
  applySmoothing: false,
  smoothIterations: 1,
  smoothFactor: 0.5,
  
  // Lighting
  sunIntensity: 1.0,
  sunElevation: 45,
  sunAzimuth: 45,
  
  // Procedural texturing
  heightScale: 1.0,
  rockHeight: 0.4,
  moistureScale: 1.0,
  moistureNoiseScale: 0.1,
  terrainBlendSharpness: 2.0
};

function TerrainGenerator() {
  const [params, setParams] = usePersistentState('terrainParams', defaultParams);

  const noise2D = useMemo(() => createImprovedNoise2D(params.seed), [params.seed]);
  const erosionKernel = useMemo(() => createErosionKernel(params.erosionRadius), [params.erosionRadius]);
  const terrainGeometry = useMemo(() => generateTerrain(params, noise2D, erosionKernel), [params, noise2D, erosionKernel]);

  const terrainMaterial = useMemo(() => {
    return createTerrainMaterial({
      heightScale: params.heightScale,
      rockHeight: params.rockHeight,
      moistureScale: params.moistureScale,
      moistureNoiseScale: params.moistureNoiseScale,
      terrainBlendSharpness: params.terrainBlendSharpness
    });
  }, [
    params.heightScale,
    params.rockHeight,
    params.moistureScale,
    params.moistureNoiseScale,
    params.terrainBlendSharpness
  ]);

  const sunPosition = useMemo(() => {
    const elevationRad = THREE.MathUtils.degToRad(params.sunElevation);
    const azimuthRad = THREE.MathUtils.degToRad(params.sunAzimuth);
    return [
      Math.cos(azimuthRad) * Math.cos(elevationRad) * 10,
      Math.sin(azimuthRad) * Math.cos(elevationRad) * 10,
      Math.sin(elevationRad) * 10
    ];
  }, [params.sunElevation, params.sunAzimuth]);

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
      segments: prev.segments,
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
        <Canvas shadows camera={{ position: [15, 15, 15], fov: 50 }}>
          <ambientLight intensity={params.sunIntensity * 0.2} />
          <directionalLight
            intensity={params.sunIntensity}
            position={sunPosition}
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
          />

          <mesh geometry={terrainGeometry} rotation={[-Math.PI / 2, 0, 0]} material={terrainMaterial} />

          <gridHelper args={[20, 20, '#444', '#222']} />
          <axesHelper args={[5]} />
          <OrbitControls enableZoom enableRotate enablePan />
        </Canvas>
      </div>
    </div>
  );
}

export default TerrainGenerator;