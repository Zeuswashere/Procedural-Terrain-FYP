import React, { useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import SettingsPanel from './components/SettingsPanel';
import PresetPanel from './components/PresetPanel';
import { createImprovedNoise2D, createErosionKernel, generateTerrain } from './services/TerrainGeneratorService';
import { createTerrainMaterial, loadTexture } from './services/TerrainMaterialService';
import usePersistentState from './hooks/usePersistentState';

// Default parameters
const defaultParams = {
  // Base terrain
  width: 10,
  height: 10,
  widthSegments: 128,
  heightSegments: 128,
  
  // Multi-layered noise for better scaling
  amplitude: 2.5,
  frequency: 0.15,
  octaves: 8,           // Increased for better detail at different scales
  lacunarity: 2.1,      // Adjusted for better feature scaling
  gain: 0.45,          // Balanced for multi-scale features
  seed: Math.floor(Math.random() * 100000),
  
  // Enhanced ridge formation
  ridged: true,
  ridgedOffset: 0.7,
  
  // Fractal Brownian Motion modifications
  useDomainWarp: true,
  warpType: 'fractal',  // Changed to fractal for better large-scale features
  warpStrength: 0.25,   // Subtle warping
  warpFrequency: 0.2,   // Very low frequency for large-scale variation
  warpIterations: 2,    // Two iterations for natural variation
  
  // Progressive erosion
  waterLevel: 0.1,
  applyErosion: true,
    erosionType: 'hydraulic',
  erosionIterations: 80,    // More iterations for smoother results
  erosionFactor: 0.04,      // Reduced for more subtle erosion
  erosionRadius: 4,         // Larger radius for broader erosion features
  
  // Enhanced smoothing
  applySmoothing: true,
  smoothIterations: 2,
  smoothFactor: 0.35,       // Reduced for more natural peaks
  
  // Lighting
    sunIntensity: 1.0,
    sunElevation: 45,
    sunAzimuth: 45,
    
  // Texturing
  textureScale: 0.1,
  textureBlendSharpness: 1.0,
  albedoTexture: null,
  normalTexture: null,
  roughnessTexture: null,
  aoTexture: null
};

function TerrainGenerator() {
  const [params, setParams] = usePersistentState('terrainParams', defaultParams);
  const [textures, setTextures] = useState({
    albedo: null,
    normal: null,
    roughness: null,
    ao: null
  });

  const noise2D = useMemo(() => createImprovedNoise2D(params.seed), [params.seed]);
  const erosionKernel = useMemo(() => createErosionKernel(params.erosionRadius), [params.erosionRadius]);
  const terrainGeometry = useMemo(() => generateTerrain(params, noise2D, erosionKernel), [params, noise2D, erosionKernel]);

  const terrainMaterial = useMemo(() => {
    return createTerrainMaterial(textures, {
      textureScale: params.textureScale,
      textureBlendSharpness: params.textureBlendSharpness
    });
  }, [textures, params.textureScale, params.textureBlendSharpness]);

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

  const handleTextureUpload = async (type, file) => {
    try {
      const url = URL.createObjectURL(file);
      const texture = await loadTexture(url);
      setTextures(prev => ({ ...prev, [type]: texture }));
      setParams(prev => ({ ...prev, [`${type}Texture`]: url }));
    } catch (error) {
      console.error('Error loading texture:', error);
    }
  };

  const handleReset = () => {
    setParams(defaultParams);
    setTextures({
      albedo: null,
      normal: null,
      roughness: null,
      ao: null
    });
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
      textureScale: prev.textureScale,
      textureBlendSharpness: prev.textureBlendSharpness,
      albedoTexture: prev.albedoTexture,
      normalTexture: prev.normalTexture,
      roughnessTexture: prev.roughnessTexture,
      aoTexture: prev.aoTexture,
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
        onTextureUpload={handleTextureUpload}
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