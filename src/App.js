import React, { useState, useMemo, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { createNoise2D } from 'simplex-noise';
import Alea from 'alea';

// Improved noise function with better frequency handling
function createImprovedNoise2D(seed) {
  const prng = Alea(seed);
  const noise2D = createNoise2D(prng);
  
  return (x, y, frequency = 1.0) => {
    // Apply non-linear scaling to frequency to reduce repetition
    const scaledFreq = Math.pow(frequency, 0.85);
    return noise2D(x * scaledFreq, y * scaledFreq);
  };
}

// Improved erosion kernel
function createErosionKernel(radius) {
  const kernel = [];
  const radiusSq = radius * radius;
  
  for (let y = -radius; y <= radius; y++) {
    for (let x = -radius; x <= radius; x++) {
      const distSq = x * x + y * y;
      if (distSq <= radiusSq) {
        const weight = 1 - Math.sqrt(distSq) / radius;
        kernel.push({ x, y, weight });
      }
    }
  }
  
  return kernel;
}

function TerrainGenerator() {
  const [params, setParams] = useState({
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
    waterLevel: 0,
    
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
  });

  // Improved noise function with better frequency handling
  const noise2D = useMemo(() => createImprovedNoise2D(params.seed), [params.seed]);

  // Memoized erosion kernel
  const erosionKernel = useMemo(() => 
    createErosionKernel(params.erosionRadius), 
    [params.erosionRadius]
  );

  const generateTerrain = useCallback(() => {
    const geometry = new THREE.PlaneGeometry(
      params.width,
      params.height,
      params.widthSegments,
      params.heightSegments
    );

    const positionAttr = geometry.attributes.position;
    const positions = positionAttr.array;
    const width = params.widthSegments + 1;
    const height = params.heightSegments + 1;

    // Generate base noise with improved frequency handling
    for(let i = 0; i < positionAttr.count; i++) {
      const x = positionAttr.getX(i);
      const y = positionAttr.getY(i);
      
      let noiseValue = 0;
      let amplitudeSum = 0;
      let currentAmplitude = 1;
      let currentFrequency = params.frequency;

      for(let o = 0; o < params.octaves; o++) {
        let nx = x * currentFrequency;
        let ny = y * currentFrequency;

        // Improved domain warp with less distortion artifacts
        if (params.useDomainWarp && o > 0) {
          if (params.warpType === 'fractal') {
            let warpX = 0, warpY = 0;
            let amp = 1, freq = params.warpFrequency * currentFrequency;
            
            for (let i = 0; i < params.warpIterations; i++) {
              warpX += noise2D(nx * freq, ny * freq) * amp;
              warpY += noise2D(nx * freq + 100, ny * freq + 100) * amp;
              amp *= 0.5;
              freq *= 2;
            }
            nx += warpX * params.warpStrength * currentFrequency;
            ny += warpY * params.warpStrength * currentFrequency;
          } else {
            const warpStrength = params.warpStrength * currentFrequency;
            nx += noise2D(nx, ny) * warpStrength;
            ny += noise2D(nx + 100, ny + 100) * warpStrength;
          }
        }

        let sample = noise2D(nx, ny, currentFrequency);
        
        if (params.ridged) {
          sample = params.ridgedOffset - Math.abs(sample);
          sample *= sample;
        }

        noiseValue += sample * currentAmplitude;
        amplitudeSum += currentAmplitude;
        currentAmplitude *= params.gain;
        currentFrequency *= params.lacunarity;
      }
      
      positions[i * 3 + 2] = Math.max(noiseValue / amplitudeSum * params.amplitude, params.waterLevel);
    }

    // Improved erosion with kernel optimization
    if (params.applyErosion) {
      const tempPositions = new Float32Array(positions);
      
      for (let iter = 0; iter < params.erosionIterations; iter++) {
        for (let i = 0; i < positions.length; i += 3) {
          const x = (i / 3) % width;
          const y = Math.floor((i / 3) / width);
          
          if (x < params.erosionRadius || x >= width - params.erosionRadius || 
              y < params.erosionRadius || y >= height - params.erosionRadius) continue;
              
          const centerIdx = y * width + x;
          const centerZ = positions[centerIdx * 3 + 2];
          
          let totalDiff = 0;
          let totalWeight = 0;
          
          for (const {x: dx, y: dy, weight} of erosionKernel) {
            if (dx === 0 && dy === 0) continue;
            
            const nx = x + dx;
            const ny = y + dy;
            const nIdx = ny * width + nx;
            const nZ = positions[nIdx * 3 + 2];
            
            totalDiff += (centerZ - nZ) * weight;
            totalWeight += weight;
          }
          
          const avgDiff = totalDiff / totalWeight;
          
          switch(params.erosionType) {
            case 'hydraulic':
              if (avgDiff > 0) {
                tempPositions[centerIdx * 3 + 2] -= params.erosionFactor * avgDiff;
              }
              break;
              
            case 'thermal':
              if (avgDiff > 0.1) {
                tempPositions[centerIdx * 3 + 2] -= params.erosionFactor * 0.5;
                // Redistribute to neighbors
                for (const {x: dx, y: dy, weight} of erosionKernel) {
                  if (dx === 0 && dy === 0) continue;
                  const nIdx = (y + dy) * width + (x + dx);
                  tempPositions[nIdx * 3 + 2] += params.erosionFactor * 0.5 * (weight / totalWeight);
                }
              }
              break;
              
            case 'tectonic':
              if (Math.random() > 0.9) {
                const displacement = (Math.random() * 2 - 1) * params.erosionFactor;
                tempPositions[centerIdx * 3 + 2] += displacement;
              }
              break;
          }
        }
        
        // Update positions after each iteration
        positions.set(tempPositions);
      }
    }

    // Enhanced smoothing with edge handling
    if (params.applySmoothing) {
      const tempPositions = new Float32Array(positions);
      const smoothKernel = [
        {x: -1, y: -1, weight: 0.5}, {x: 0, y: -1, weight: 1}, {x: 1, y: -1, weight: 0.5},
        {x: -1, y: 0, weight: 1}, {x: 1, y: 0, weight: 1},
        {x: -1, y: 1, weight: 0.5}, {x: 0, y: 1, weight: 1}, {x: 1, y: 1, weight: 0.5}
      ];
      const kernelWeight = 6; // Sum of weights
      
      for (let iter = 0; iter < params.smoothIterations; iter++) {
        for (let i = 0; i < positions.length; i += 3) {
          const x = (i / 3) % width;
          const y = Math.floor((i / 3) / width);
          
          if (x === 0 || x === width - 1 || y === 0 || y === height - 1) continue;
          
          let sum = positions[i + 2] * kernelWeight; // Center weight
          
          for (const {x: dx, y: dy, weight} of smoothKernel) {
            const nIdx = (y + dy) * width + (x + dx);
            sum += positions[nIdx * 3 + 2] * weight;
          }
          
          const avg = sum / (kernelWeight * 2); // Normalize
          tempPositions[i + 2] = THREE.MathUtils.lerp(
            positions[i + 2], 
            avg, 
            params.smoothFactor
          );
        }
        
        positions.set(tempPositions);
      }
    }

    positionAttr.needsUpdate = true;
    geometry.computeVertexNormals();
    
    // Fix edge normals to prevent visible seams
    const normals = geometry.attributes.normal.array;
    for (let i = 0; i < positionAttr.count; i++) {
      const x = (i % width);
      const y = Math.floor(i / width);
      
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
        normals[i * 3 + 2] = 1; // Point normals mostly upward at edges
      }
    }
    geometry.attributes.normal.needsUpdate = true;
    
    return geometry;
  }, [params, noise2D, erosionKernel]);

  const terrainGeometry = useMemo(() => generateTerrain(), [generateTerrain]);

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

  // ParameterControl component
  const ParameterControl = ({ label, type, value, onChange, options, min, max, step }) => {
    const inputStyle = { 
      width: '100%',
      padding: '5px',
      backgroundColor: '#333',
      border: '1px solid #444',
      color: '#fff'
    };
    
    return (
      <div style={{ marginBottom: '15px' }}>
        <label style={{ display: 'block', marginBottom: '5px', color: '#d4d4d4' }}>
          {label}:
          {type === 'range' && <span style={{ marginLeft: '10px', color: '#569cd6' }}>{value}</span>}
        </label>
        
        {type === 'range' && (
          <input type="range" min={min} max={max} step={step} value={value} 
            onChange={e => onChange(e.target.value)} style={{ width: '100%' }} />
        )}
        
        {type === 'number' && (
          <input type="number" min={min} max={max} value={value} 
            onChange={e => onChange(e.target.value)} style={inputStyle} />
        )}
        
        {type === 'checkbox' && (
          <input type="checkbox" checked={value} onChange={e => onChange(e.target.checked)} 
            style={{ marginLeft: '10px' }} />
        )}
        
        {type === 'select' && (
          <select value={value} onChange={e => onChange(e.target.value)} style={inputStyle}>
            {options.map(option => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        )}
        
        {type === 'color' && (
          <input type="color" value={value} onChange={e => onChange(e.target.value)} 
            style={{ ...inputStyle, height: '30px', cursor: 'pointer' }} />
        )}
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', backgroundColor: '#1e1e1e', color: '#ffffff' }}>
      {/* Parameters Panel */}
      <div style={{ width: '400px', padding: '20px', overflowY: 'auto', borderRight: '1px solid #333', backgroundColor: '#252526' }}>
        <h2 style={{ marginBottom: '20px', color: '#569cd6' }}>Terrain Generator</h2>
        
        {/* Base Terrain */}
        <div style={{ marginBottom: '25px' }}>
          <h3 style={{ color: '#9cdcfe', borderBottom: '1px solid #333', paddingBottom: '5px' }}>Base Terrain</h3>
          <ParameterControl label="Width" type="range" min="1" max="20" step="0.1" value={params.width} onChange={v => handleParamChange('width', +v)} />
          <ParameterControl label="Height" type="range" min="1" max="20" step="0.1" value={params.height} onChange={v => handleParamChange('height', +v)} />
          <ParameterControl label="Segments" type="number" min="4" max="128" value={params.widthSegments} onChange={v => {
            handleParamChange('widthSegments', +v);
            handleParamChange('heightSegments', +v);
          }} />
        </div>

        {/* Noise Parameters */}
        <div style={{ marginBottom: '25px' }}>
          <h3 style={{ color: '#9cdcfe', borderBottom: '1px solid #333', paddingBottom: '5px' }}>Noise</h3>
          <ParameterControl label="Amplitude" type="range" min="0" max="5" step="0.1" value={params.amplitude} onChange={v => handleParamChange('amplitude', +v)} />
          <ParameterControl label="Frequency" type="range" min="0.1" max="5" step="0.1" value={params.frequency} onChange={v => handleParamChange('frequency', +v)} />
          <ParameterControl label="Octaves" type="number" min="1" max="8" value={params.octaves} onChange={v => handleParamChange('octaves', +v)} />
          <ParameterControl label="Lacunarity" type="range" min="1" max="3" step="0.1" value={params.lacunarity} onChange={v => handleParamChange('lacunarity', +v)} />
          <ParameterControl label="Gain" type="range" min="0" max="1" step="0.1" value={params.gain} onChange={v => handleParamChange('gain', +v)} />
          <ParameterControl label="Seed" type="number" value={params.seed} onChange={v => handleParamChange('seed', +v)} />
          <ParameterControl label="Ridged Noise" type="checkbox" value={params.ridged} onChange={v => handleParamChange('ridged', v)} />
          {params.ridged && (
            <ParameterControl label="Ridged Offset" type="range" min="0" max="2" step="0.1" value={params.ridgedOffset} onChange={v => handleParamChange('ridgedOffset', +v)} />
          )}
          <ParameterControl label="Water Level" type="range" min="0" max="5" step="0.1" value={params.waterLevel} onChange={v => handleParamChange('waterLevel', +v)} />
        </div>

        {/* Domain Warp */}
        <div style={{ marginBottom: '25px' }}>
          <h3 style={{ color: '#9cdcfe', borderBottom: '1px solid #333', paddingBottom: '5px' }}>Domain Warp</h3>
          <ParameterControl label="Use Domain Warp" type="checkbox" value={params.useDomainWarp} onChange={v => handleParamChange('useDomainWarp', v)} />
          {params.useDomainWarp && (
            <>
              <ParameterControl label="Warp Type" type="select" options={[
                { value: 'simplex', label: 'Simple' },
                { value: 'fractal', label: 'Fractal' }
              ]} value={params.warpType} onChange={v => handleParamChange('warpType', v)} />
              <ParameterControl label="Warp Strength" type="range" min="0" max="2" step="0.1" value={params.warpStrength} onChange={v => handleParamChange('warpStrength', +v)} />
              <ParameterControl label="Warp Frequency" type="range" min="0.1" max="3" step="0.1" value={params.warpFrequency} onChange={v => handleParamChange('warpFrequency', +v)} />
              {params.warpType === 'fractal' && (
                <ParameterControl label="Warp Iterations" type="number" min="1" max="5" value={params.warpIterations} onChange={v => handleParamChange('warpIterations', +v)} />
              )}
            </>
          )}
        </div>

        {/* Improved Erosion */}
        <div style={{ marginBottom: '25px' }}>
          <h3 style={{ color: '#9cdcfe', borderBottom: '1px solid #333', paddingBottom: '5px' }}>Erosion</h3>
          <ParameterControl label="Apply Erosion" type="checkbox" value={params.applyErosion} onChange={v => handleParamChange('applyErosion', v)} />
          {params.applyErosion && (
            <>
              <ParameterControl label="Erosion Type" type="select" options={[
                { value: 'hydraulic', label: 'Hydraulic' },
                { value: 'thermal', label: 'Thermal' },
                { value: 'tectonic', label: 'Tectonic' }
              ]} value={params.erosionType} onChange={v => handleParamChange('erosionType', v)} />
              <ParameterControl label="Iterations" type="number" min="1" max="500" value={params.erosionIterations} onChange={v => handleParamChange('erosionIterations', +v)} />
              <ParameterControl label="Factor" type="range" min="0" max="0.5" step="0.01" value={params.erosionFactor} onChange={v => handleParamChange('erosionFactor', +v)} />
              <ParameterControl label="Radius" type="number" min="1" max="5" value={params.erosionRadius} onChange={v => handleParamChange('erosionRadius', +v)} />
            </>
          )}
        </div>

        {/* Enhanced Smoothing */}
        <div style={{ marginBottom: '25px' }}>
          <h3 style={{ color: '#9cdcfe', borderBottom: '1px solid #333', paddingBottom: '5px' }}>Smoothing</h3>
          <ParameterControl label="Apply Smoothing" type="checkbox" value={params.applySmoothing} onChange={v => handleParamChange('applySmoothing', v)} />
          {params.applySmoothing && (
            <>
              <ParameterControl label="Iterations" type="number" min="1" max="10" value={params.smoothIterations} onChange={v => handleParamChange('smoothIterations', +v)} />
              <ParameterControl label="Factor" type="range" min="0" max="1" step="0.1" value={params.smoothFactor} onChange={v => handleParamChange('smoothFactor', +v)} />
            </>
          )}
        </div>

        {/* Lighting & Material */}
        <div>
          <h3 style={{ color: '#9cdcfe', borderBottom: '1px solid #333', paddingBottom: '5px' }}>Lighting & Material</h3>
          <ParameterControl label="Sun Intensity" type="range" min="0" max="2" step="0.1" value={params.sunIntensity} onChange={v => handleParamChange('sunIntensity', +v)} />
          <ParameterControl label="Sun Elevation" type="range" min="0" max="90" step="1" value={params.sunElevation} onChange={v => handleParamChange('sunElevation', +v)} />
          <ParameterControl label="Sun Azimuth" type="range" min="0" max="360" step="1" value={params.sunAzimuth} onChange={v => handleParamChange('sunAzimuth', +v)} />
          <ParameterControl label="Color" type="color" value={params.materialColor} onChange={v => handleParamChange('materialColor', v)} />
          <ParameterControl label="Wireframe" type="checkbox" value={params.wireframe} onChange={v => handleParamChange('wireframe', v)} />
          <ParameterControl label="Flat Shading" type="checkbox" value={params.flatShading} onChange={v => handleParamChange('flatShading', v)} />
        </div>
      </div>

      {/* Viewport */}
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