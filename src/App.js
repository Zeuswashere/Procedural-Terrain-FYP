// eslint-disable-next-line no-unused-vars
import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import SettingsPanel from './components/SettingsPanel';
import PresetPanel from './components/PresetPanel';
import { createImprovedNoise2D, createErosionKernel, generateTerrain } from './services/TerrainGeneratorService';
import { createTerrainMaterial, createWaterPlane, applyGeometricDisplacement } from './services/TerrainMaterialService';
import usePersistentState from './hooks/usePersistentState';
import Water from './components/Water';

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
  
  // Displacement parameters
  displacementScale: 1.0,
  displacementRoughness: 0.5,
  detailScale: 0.1,
  detailRoughness: 0.3,
  detailFrequency: 4.0,
  detailPersistence: 0.5,
  microScale: 0.5,
  microRoughness: 0.2,
  microFrequency: 8.0,
  microPersistence: 0.3,
  
  // LOD parameters
  lodLevel: 0,
  maxLodLevel: 3,
  lodTransitionDistance: 100,
  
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
  heightScale: 0.5,
  rockHeight: 0.6,
  moistureScale: 0.8,
  moistureNoiseScale: 0.05,
  terrainBlendSharpness: 1.5,
  textureResolution: 1.0,
  sedimentCurvatureIntensity: 0.5,
  
  // Water parameters
  enableWater: false,
  waterColor: new THREE.Color(0x0077be),
  waterOpacity: 0.8
};

function TerrainGenerator() {
  const [params, setParams] = usePersistentState('terrainParams', defaultParams);

  const noise2D = useMemo(() => createImprovedNoise2D(params.seed), [params.seed]);
  const erosionKernel = useMemo(() => createErosionKernel(params.erosionRadius), [params.erosionRadius]);
  
  // Generate base terrain geometry
  const baseGeometry = useMemo(() => generateTerrain(params, noise2D, erosionKernel), [params, noise2D, erosionKernel]);
  
  // Apply geometric displacement to the terrain
  const terrainGeometry = useMemo(() => {
    return applyGeometricDisplacement(baseGeometry, {
      // Base displacement
      displacementScale: params.displacementScale,
      displacementRoughness: params.displacementRoughness,
      
      // Detail layer
      detailScale: params.detailScale,
      detailRoughness: params.detailRoughness,
      detailFrequency: params.detailFrequency,
      detailPersistence: params.detailPersistence,
      
      // Micro detail
      microScale: params.microScale,
      microRoughness: params.microRoughness,
      microFrequency: params.microFrequency,
      microPersistence: params.microPersistence,
      
      // LOD
      lodLevel: params.lodLevel,
      maxLodLevel: params.maxLodLevel,
      lodTransitionDistance: params.lodTransitionDistance
    });
  }, [
    baseGeometry,
    params.displacementScale,
    params.displacementRoughness,
    params.detailScale,
    params.detailRoughness,
    params.detailFrequency,
    params.detailPersistence,
    params.microScale,
    params.microRoughness,
    params.microFrequency,
    params.microPersistence,
    params.lodLevel,
    params.maxLodLevel,
    params.lodTransitionDistance
  ]);

  const terrainMaterial = useMemo(() => {
    return createTerrainMaterial({
      heightScale: params.heightScale,
      rockHeight: params.rockHeight,
      moistureScale: params.moistureScale,
      moistureNoiseScale: params.moistureNoiseScale,
      terrainBlendSharpness: params.terrainBlendSharpness,
      textureResolution: params.textureResolution,
      sedimentCurvatureIntensity: params.sedimentCurvatureIntensity
    });
  }, [
    params.heightScale,
    params.rockHeight,
    params.moistureScale,
    params.moistureNoiseScale,
    params.terrainBlendSharpness,
    params.textureResolution,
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
        <Canvas shadows camera={{ position: [15, 15, 15], fov: 50 }} localClippingEnabled={true}>
          <ambientLight intensity={params.sunIntensity * 0.2} />
          <directionalLight
            intensity={params.sunIntensity}
            position={[
              Math.cos(params.sunAzimuth) * Math.cos(params.sunElevation),
              Math.sin(params.sunElevation),
              Math.sin(params.sunAzimuth) * Math.cos(params.sunElevation)
            ]}
            castShadow
            shadowMapSize={[2048, 2048]}
          />

          {/* eslint-disable-next-line react/no-unknown-property */}
          <mesh geometry={terrainGeometry} rotation={[-Math.PI / 2, 0, 0]} material={terrainMaterial} />
          {waterPlane && <Water object={waterPlane} />}

          {/* eslint-disable-next-line react/no-unknown-property */}
          <gridHelper args={[20, 20, '#444', '#222']} />
          {/* eslint-disable-next-line react/no-unknown-property */}
          <axesHelper args={[5]} />
          <OrbitControls enableZoom enableRotate enablePan />
        </Canvas>
      </div>
    </div>
  );
}

export default TerrainGenerator;