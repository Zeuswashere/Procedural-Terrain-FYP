import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import SettingsPanel from './components/SettingsPanel';
import { createImprovedNoise2D, createErosionKernel, generateTerrain } from './services/TerrainGeneratorService';
import usePersistentState from './hooks/usePersistentState';

// Default parameters
const defaultParams = {
  width: 10,
  height: 10,
  widthSegments: 64,
  heightSegments: 64,
  amplitude: 1.0,
  frequency: 1.0,
  octaves: 4,
  lacunarity: 2.0,
  gain: 0.5,
  seed: Math.floor(Math.random() * 100000),
  ridged: false,
  ridgedOffset: 1.0,
  waterLevel: -0.5,
  
  useDomainWarp: false,
  warpType: 'simplex',
  warpStrength: 0.5,
  warpFrequency: 1.0,
  warpIterations: 3,
  
  applyErosion: false,
  erosionType: 'hydraulic',
  erosionIterations: 50,
  erosionFactor: 0.05,
  erosionRadius: 2,
  
  applySmoothing: false,
  smoothIterations: 1,
  smoothFactor: 0.5,
  
  sunIntensity: 1.0,
  sunElevation: 45,
  sunAzimuth: 45,
  
  materialColor: '#888888',
  wireframe: false,
  flatShading: true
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

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', backgroundColor: '#1e1e1e', color: '#ffffff' }}>
      <SettingsPanel params={params} onParamChange={handleParamChange} />
      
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

          <gridHelper args={[20, 20, '#444', '#222']} />
          <axesHelper args={[5]} />
          <OrbitControls enableZoom enableRotate enablePan />
        </Canvas>
      </div>
    </div>
  );
}

export default TerrainGenerator;