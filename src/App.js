import React, { useState, useMemo, useCallback } from 'react';
import { useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { createNoise2D } from 'simplex-noise';





function TerrainGenerator() {
  
  const [params, setParams] = useState({
    // Terrain parameters
    width: 10,
    height: 10,
    widthSegments: 64,
    heightSegments: 64,
    amplitude: 1.0,
    frequency: 1.0,
    octaves: 4,
    lacunarity: 2.0,
    gain: 0.5,
    seed: 12345,
    ridged: false,
    ridgedOffset: 1.0,
    waterLevel: 0,
    minHeight: 0,
    maxHeight: 5,
    
    // Domain warp
    useDomainWarp: false,
    warpType: 'simplex',
    warpStrength: 0.5,
    warpFrequency: 1.0,
    warpIterations: 3,
    
    // Improved erosion
    applyErosion: false,
    erosionType: 'hydraulic',
    erosionIterations: 50,
    erosionFactor: 0.05,
    erosionRadius: 2,
    
    // Enhanced smoothing
    applySmoothing: false,
    smoothIterations: 1,
    smoothFactor: 0.5,
    
    // Lighting
    sunIntensity: 1.0,
    sunElevation: 45,
    sunAzimuth: 45,
    
    // Material
    materialColor: '#888888',
    wireframe: false,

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
  });

  // Memoized noise function
  const noise2D = useMemo(() => createNoise2D(() => Math.sin(params.seed)), [params.seed]);
  /*
  function Rock({ position, rotation, scale }) {
    const geometry = useMemo(() => {
      const geom = new THREE.SphereGeometry(0.4, 16, 16); // Increased size and resolution
      const positions = geom.attributes.position.array;
      for(let i = 0; i < positions.length; i += 3) {
        const noise = Math.random() * 0.8 - 0.4; // Increased variation
        positions[i] *= (1 + noise);
        positions[i + 1] *= (1 + noise);
        positions[i + 2] *= (1 + noise);
      }
      geom.computeVertexNormals();
      return geom;
    }, []);
  
    const rockColor = useMemo(() => {
      const baseHue = Math.random() * 0.1 + 0.05;
      const saturation = Math.random() * 0.2 + 0.1;
      const lightness = Math.random() * 0.2 + 0.4;
      return `hsl(${baseHue * 360}, ${saturation * 100}%, ${lightness * 100}%)`;
    }, []);
  
    return (
      <mesh 
        position={position} 
        rotation={rotation} 
        scale={scale}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial 
          color={rockColor}
          roughness={0.7} // More visible in shadows
          metalness={0.3} // More reflective
          emissive={rockColor} // Add subtle glow
          emissiveIntensity={0.1} // Control glow intensity
        />
      </mesh>
    );
  }*/
    function Rock({ position, rotation, scale }) {
      const geometry = useMemo(() => {
        // Start with a base icosahedron for better rock shape
        const geom = new THREE.IcosahedronGeometry(0.5, 2);
        
        // Apply moderate noise to vertices
        const pos = geom.attributes.position;
        const originalPositions = pos.array.slice(); // Copy original positions
        
        for (let i = 0; i < pos.count; i++) {
          const strength = 0.3; // Reduced from 0.8 to prevent collapse
          const nx = originalPositions[i * 3] * (1 + (Math.random() * strength - strength/2));
          const ny = originalPositions[i * 3 + 1] * (1 + (Math.random() * strength - strength/2));
          const nz = originalPositions[i * 3 + 2] * (1 + (Math.random() * strength - strength/2));
          
          pos.setXYZ(i, nx, ny, nz);
        }
        
        geom.computeVertexNormals();
        return geom;
      }, []);
    
      // Simplified color generation
      const rockColor = useMemo(() => {
        const hue = params.rockBaseHue/360 + (Math.random() * params.rockColorVariation/360);
        const saturation = (params.rockMinSaturation + Math.random() * 
                           (params.rockMaxSaturation - params.rockMinSaturation))/100;
        const lightness = 0.4 + Math.random() * 0.2;
        return new THREE.Color().setHSL(hue, saturation, lightness);
      }, [params]);
    
      return (
        <mesh
          position={position}
          rotation={rotation}
          scale={scale}
          castShadow
          receiveShadow
          renderOrder={1} // Ensure rocks render above terrain
        >
          <bufferGeometry attach="geometry" {...geometry} />
          <meshStandardMaterial
            color={rockColor}
            roughness={params.rockRoughness}
            metalness={params.rockMetalness}
            emissive={rockColor}
            emissiveIntensity={params.rockEmissive}
            flatShading={true}
          />
        </mesh>
      );
    }
  
    function RockScatter({ terrainGeometry }) {
      const rocks = useMemo(() => {
        const width = params.widthSegments + 1;
        const height = params.heightSegments + 1;
        const positions = terrainGeometry.attributes.position.array;
        const rockCount = Math.floor((params.width * params.height * params.maxRocksPerSquareMeter) / 100);
    
        // Height map calculation
        const heightMap = [];
        for (let y = 0; y < height; y++) {
          heightMap[y] = [];
          for (let x = 0; x < width; x++) {
            const idx = (y * width + x) * 3;
            heightMap[y][x] = positions[idx + 2];
          }
        }
    
        // Slope map calculation
        const slopeMap = Array(height).fill().map(() => Array(width).fill(0));
        for (let y = 1; y < height - 1; y++) {
          for (let x = 1; x < width - 1; x++) {
            const dx = (heightMap[y][x+1] - heightMap[y][x-1]) / 2;
            const dy = (heightMap[y+1][x] - heightMap[y-1][x]) / 2;
            slopeMap[y][x] = Math.sqrt(dx*dx + dy*dy);
          }
        }
    
        const scatteredRocks = [];
        const placedPositions = new Set();
    
        for (let i = 0; i < rockCount * 3; i++) {
          const x = Math.floor(Math.random() * (width - 4)) + 2;
          const y = Math.floor(Math.random() * (height - 4)) + 2;
          const idx = (y * width + x) * 3;
    
          if (placedPositions.has(`${x},${y}`)) continue;
    
          const currentHeight = positions[idx + 2];
          
          // Only place rocks near water level (mountain bases)
          const heightThreshold = 0.1; // How close to water level
          if (Math.abs(currentHeight - params.waterLevel) > heightThreshold) continue;
    
          // Check if this is a mountain base (has higher neighbors)
          let higherNeighbors = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (dx === 0 && dy === 0) continue;
              const nIdx = ((y + dy) * width + (x + dx)) * 3;
              if (positions[nIdx + 2] > currentHeight * 1.1) higherNeighbors++;
            }
          }
    
          if (higherNeighbors >= 2) {
            placedPositions.add(`${x},${y}`);
            scatteredRocks.push({
              position: [
                positions[idx],
                positions[idx + 2] + 0.05, // Slightly above surface
                -positions[idx + 1]
              ],
              rotation: [
                Math.random() * Math.PI * 2,
                Math.random() * Math.PI * 2,
                Math.random() * Math.PI * 2
              ],
              scale: [
                params.rockSize * (0.7 + Math.random() * 0.6),
                params.rockSize * (0.5 + Math.random() * 0.5),
                params.rockSize * (0.7 + Math.random() * 0.6)
              ]
            });
    
            if (scatteredRocks.length >= rockCount) break;
          }
        }
    
        return scatteredRocks;
      }, [terrainGeometry, params]);
    
      const rockGeometry = useMemo(() => {
        const geom = new THREE.OctahedronGeometry(0.5, 0);
        const pos = geom.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const strength = 0.2;
          pos.setX(i, pos.getX(i) * (1 + (Math.random() * strength - strength/2)));
          pos.setY(i, pos.getY(i) * (1 + (Math.random() * strength - strength/2)));
          pos.setZ(i, pos.getZ(i) * (1 + (Math.random() * strength - strength/2)));
        }
        geom.computeVertexNormals();
        return geom;
      }, []);
    
      const rockMaterial = useMemo(() => {
        return new THREE.MeshStandardMaterial({
          roughness: params.rockRoughness,
          metalness: params.rockMetalness,
          flatShading: true,
          color: new THREE.Color().setHSL(
            params.rockBaseHue/360,
            (params.rockMinSaturation + params.rockMaxSaturation)/200,
            0.3 + Math.random() * 0.2
          )
        });
      }, [params]);
    
      return (
        <group>
          {rocks.map((rock, i) => {
            const hue = params.rockBaseHue/360 + (Math.random() * params.rockColorVariation/360);
            const saturation = (params.rockMinSaturation + Math.random() * 
                              (params.rockMaxSaturation - params.rockMinSaturation))/100;
            const lightness = 0.3 + Math.random() * 0.2;
            const color = new THREE.Color().setHSL(hue, saturation, lightness);
    
            return (
              <mesh
                key={i}
                geometry={rockGeometry}
                position={rock.position}
                rotation={rock.rotation}
                scale={rock.scale}
                castShadow
                receiveShadow
              >
                <primitive 
                  object={rockMaterial.clone()} 
                  attach="material" 
                  color={color}
                  emissive={color}
                  emissiveIntensity={params.rockEmissive}
                />
              </mesh>
            );
          })}
        </group>
      );
    }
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

    // Generate base noise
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

        // Domain warp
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
            nx += warpX * params.warpStrength;
            ny += warpY * params.warpStrength;
          } else {
            nx += noise2D(nx, ny) * params.warpStrength;
            ny += noise2D(nx + 100, ny + 100) * params.warpStrength;
          }
        }

        let sample = noise2D(nx, ny);
        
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
      positions[i * 3 + 2] = Math.max(
        noiseValue / amplitudeSum * params.amplitude,
        params.minHeight
      );
    
    }

    // Improved erosion
    if (params.applyErosion) {
      const erosionRadius = Math.max(1, Math.min(params.erosionRadius, 5));
      const tempPositions = new Float32Array(positions);
      
      for (let iter = 0; iter < params.erosionIterations; iter++) {
        for (let i = 0; i < positions.length; i += 3) {
          const x = (i / 3) % width;
          const y = Math.floor((i / 3) / width);
          
          if (x < erosionRadius || x >= width - erosionRadius || 
              y < erosionRadius || y >= height - erosionRadius) continue;
              
          const centerIdx = y * width + x;
          const centerZ = positions[centerIdx * 3 + 2];
          
          // Collect neighbors
          let totalDiff = 0;
          let neighborCount = 0;
          
          for (let dy = -erosionRadius; dy <= erosionRadius; dy++) {
            for (let dx = -erosionRadius; dx <= erosionRadius; dx++) {
              if (dx === 0 && dy === 0) continue;
              
              const nx = x + dx;
              const ny = y + dy;
              const nIdx = ny * width + nx;
              const nZ = positions[nIdx * 3 + 2];
              
              totalDiff += (centerZ - nZ);
              neighborCount++;
            }
          }
          
          const avgDiff = totalDiff / neighborCount;
          
          switch(params.erosionType) {
            case 'hydraulic':
              if (avgDiff > 0) {
                tempPositions[centerIdx * 3 + 2] -= params.erosionFactor * avgDiff;
              }
              break;
              
            case 'thermal':
              if (avgDiff > 0.1) {
                tempPositions[centerIdx * 3 + 2] -= params.erosionFactor * 0.5;
              }
              break;
              
            case 'tectonic':
              if (Math.random() > 0.9) {
                tempPositions[centerIdx * 3 + 2] += (Math.random() * 2 - 1) * params.erosionFactor;
              }
              break;
          }
        }
        
        // Update positions after each iteration
        positions.set(tempPositions);
      }
    }

    // Enhanced smoothing
    if (params.applySmoothing) {
      const tempPositions = new Float32Array(positions);
      
      for (let iter = 0; iter < params.smoothIterations; iter++) {
        for (let i = 0; i < positions.length; i += 3) {
          const x = (i / 3) % width;
          const y = Math.floor((i / 3) / width);
          
          if (x === 0 || x === width - 1 || y === 0 || y === height - 1) continue;
          
          let sum = 0;
          let count = 0;
          
          // 3x3 kernel
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const nIdx = (y + dy) * width + (x + dx);
              sum += positions[nIdx * 3 + 2];
              count++;
            }
          }
          
          const avg = sum / count;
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
    return geometry;
  }, [params, noise2D]);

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

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', backgroundColor: '#1e1e1e', color: '#ffffff' }}>
      {/* Parameters Panel */}
      <div style={{ width: '400px', padding: '20px', overflowY: 'auto', borderRight: '1px solid #333', backgroundColor: '#252526' }}>
        <h2 style={{ marginBottom: '20px', color: '#569cd6' }}>Terrain Generator</h2>
        
        {/* Base Terrain */}
        <div style={{ marginBottom: '25px' }}>
          <h3 style={{ color: '#9cdcfe', borderBottom: '1px solid #333', paddingBottom: '5px' }}>Base Terrain</h3>
          <ParameterControl 
  label="Minimum Height" 
  type="range" 
  min="0" 
  max="1" 
  step="0.1" 
  value={params.minHeight}
  onChange={v => handleParamChange('minHeight', +v)}
/>
<ParameterControl 
  label="Maximum Height" 
  type="range" 
  min="1" 
  max="5" 
  step="0.1" 
  value={params.maxHeight}
  onChange={v => handleParamChange('maxHeight', +v)}
/>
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
        </div>
        <div>
        <h3 style={{ color: '#9cdcfe', borderBottom: '1px solid #333', paddingBottom: '5px' }}>Rocks</h3>
          <ParameterControl 
            label="Enable Rocks" 
            type="checkbox" 
            value={params.enableRocks}
            onChange={v => handleParamChange('enableRocks', v)} 
          />
          <ParameterControl 
            label="Max Rocks per Square Meter" 
            type="number"
            min="1"
            max="100"
            value={params.maxRocksPerSquareMeter}
            onChange={v => handleParamChange('maxRocksPerSquareMeter', +v)}
          />
        </div>
        <h3 style={{ color: '#9cdcfe', borderBottom: '1px solid #333', paddingBottom: '5px' }}>Rock Colors</h3>
  <ParameterControl 
    label="Base Hue" 
    type="range" 
    min="0" 
    max="10" 
    step="1" 
    value={params.rockBaseHue}
    onChange={v => handleParamChange('rockBaseHue', +v)}
  />
  <ParameterControl 
    label="Color Variation" 
    type="range" 
    min="0" 
    max="100" 
    step="1" 
    value={params.rockColorVariation}
    onChange={v => handleParamChange('rockColorVariation', +v)}
  />
  <ParameterControl 
    label="Min Saturation" 
    type="range" 
    min="0" 
    max="100" 
    step="1" 
    value={params.rockMinSaturation}
    onChange={v => handleParamChange('rockMinSaturation', +v)}
  />
  <ParameterControl 
    label="Max Saturation" 
    type="range" 
    min="0" 
    max="100" 
    step="1" 
    value={params.rockMaxSaturation}
    onChange={v => handleParamChange('rockMaxSaturation', +v)}
  />
  <h3 style={{ color: '#9cdcfe', borderBottom: '1px solid #333', paddingBottom: '5px' }}>Rock Visibility</h3>
  <ParameterControl 
    label="Rock Size" 
    type="range" 
    min="0.1" 
    max="1.0" 
    step="0.1" 
    value={params.rockSize}
    onChange={v => handleParamChange('rockSize', +v)}
  />
  <ParameterControl 
    label="Material Roughness" 
    type="range" 
    min="0" 
    max="1" 
    step="0.1" 
    value={params.rockRoughness}
    onChange={v => handleParamChange('rockRoughness', +v)}
  />
  <ParameterControl 
    label="Material Metalness" 
    type="range" 
    min="0" 
    max="1" 
    step="0.1" 
    value={params.rockMetalness}
    onChange={v => handleParamChange('rockMetalness', +v)}
  />
  <ParameterControl 
    label="Emissive Intensity" 
    type="range" 
    min="0" 
    max="0.5" 
    step="0.1" 
    value={params.rockEmissive}
    onChange={v => handleParamChange('rockEmissive', +v)}
  />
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
              flatShading={true}
            />
          </mesh>

          <gridHelper args={[20, 20, '#444', '#222']} />
          <axesHelper args={[5]} />
          <OrbitControls enableZoom enableRotate enablePan />
          {params.enableRocks && (
            <RockScatter terrainGeometry={terrainGeometry} />
          )}
        </Canvas>
      </div>
    </div>
  );
}

// Optimized ParameterControl component
function ParameterControl({ label, type, value, onChange, options, min, max, step }) {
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
}

const inputStyle = { 
  width: '100%',
  padding: '5px',
  backgroundColor: '#333',
  border: '1px solid #444',
  color: '#fff'
};

export default TerrainGenerator;