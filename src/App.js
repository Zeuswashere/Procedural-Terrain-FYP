import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import SettingsPanel from './components/SettingsPanel';
import PresetPanel from './components/PresetPanel';
import RockScatter from './components/RockScatter';
import { createImprovedNoise2D, createErosionKernel, generateTerrain } from './services/TerrainGeneratorService';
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
  
  // Material
  materialColor: '#888888',
  wireframe: false,
  flatShading: true,

  // Rock scattering
  enableRocks: true,
  maxRocksPerSquareMeter: 30,
  rockBaseHue: 5,
  rockColorVariation: 20,
  rockMinSaturation: 10,
  rockMaxSaturation: 30,
  rockSize: 0.4,
  rockRoughness: 0.7,
  rockMetalness: 0.3,
  rockEmissive: 0.1,
  rockPlacement: {
    densityVariation: 0.5,
    yOffset: 0.0,
    smoothness: 0.3,
    valleyDensity: 1.5,
    plainDensity: 0.3
  }
};

function TerrainGenerator() {
  const [params, setParams] = usePersistentState('terrainParams', defaultParams);

  const noise2D = useMemo(() => createImprovedNoise2D(params.seed), [params.seed]);
  const erosionKernel = useMemo(() => createErosionKernel(params.erosionRadius), [params.erosionRadius]);
  const terrainGeometry = useMemo(() => generateTerrain(params, noise2D, erosionKernel), [params, noise2D, erosionKernel]);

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
      widthSegments: prev.widthSegments,
      heightSegments: prev.heightSegments,
      seed: prev.seed,
      materialColor: prev.materialColor,
      wireframe: prev.wireframe,
      flatShading: prev.flatShading,
      sunIntensity: prev.sunIntensity,
      sunElevation: prev.sunElevation,
      sunAzimuth: prev.sunAzimuth
    }));
  };

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', backgroundColor: '#1e1e1e', color: '#ffffff' }}>
      <SettingsPanel params={params} onParamChange={handleParamChange} onReset={handleReset} />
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

          <mesh geometry={terrainGeometry} rotation={[-Math.PI / 2, 0, 0]}>
            <meshStandardMaterial 
              color={params.materialColor}
              wireframe={params.wireframe}
              side={THREE.DoubleSide}
              flatShading={params.flatShading}
            />
          </mesh>

          <RockScatter terrainGeometry={terrainGeometry} params={params} />

          <gridHelper args={[20, 20, '#444', '#222']} />
          <axesHelper args={[5]} />
          <OrbitControls enableZoom enableRotate enablePan />
        </Canvas>
      </div>
    </div>
  );
}

export default TerrainGenerator;