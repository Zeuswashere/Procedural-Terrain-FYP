import React, { useState, useMemo, useCallback } from 'react';
import { useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { createNoise2D } from 'simplex-noise';
import { InstancedMesh } from 'three';





function TerrainGenerator() {
  const trunkRef = useRef();
  const foliageRef = useRef();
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

    rockPlacement: {
      densityVariation: 0.5,  // 0-1, controls how much density varies based on terrain
      yOffset: 0.0,          // -0.5 to 0.5, adjusts vertical placement
      smoothness: 0.3,       // 0-1, controls rock shape smoothness
      valleyDensity: 1.5,    // 0-3, multiplier for rock density in valleys
      plainDensity: 0.3      // 0-3, multiplier for rock density in plains
    },

    enableTrees: true,
    maxTreesPerSquareMeter: 5,
    
    treeSettings: {
      baseHeight: 1.5,
      heightVariation: 0.5,
      baseWidth: 0.8,
      widthVariation: 0.3,
      densityVariation: 0.7,
      forestDensity: 2.0,
      plainDensity: 1.0,
      mountainEdgeDensity: 0.5,
      colorVariation: 0.2,
      trunkColor: '#5E2C04',
      foliageColor: '#3A5F0B'
    }
  });

  // Memoized noise function
  const noise2D = useMemo(() => createNoise2D(() => Math.sin(params.seed)), [params.seed]);
 
  
    function RockScatter({ terrainGeometry }) {
      const rocks = useMemo(() => {
        if (!terrainGeometry) return []; // Early return if no geometry
        
        // Initialize dimensions first
        const width = params.widthSegments + 1;
        const height = params.heightSegments + 1;
        const positions = terrainGeometry.attributes.position.array;
        const baseRockCount = Math.floor((params.width * params.height * params.maxRocksPerSquareMeter) / 100);
    
        // Calculate terrain characteristics
        const terrainData = new Array(height);
        for (let y = 0; y < height; y++) {
          terrainData[y] = new Array(width);
          for (let x = 0; x < width; x++) {
            const idx = (y * width + x) * 3;
            terrainData[y][x] = { 
              height: positions[idx + 2],
              slope: 0,
              type: 1
            };
          }
        }
    
        // Calculate slope and terrain type
        for (let y = 1; y < height - 1; y++) {
          for (let x = 1; x < width - 1; x++) {
            const dx = (terrainData[y][x+1].height - terrainData[y][x-1].height) / 2;
            const dy = (terrainData[y+1][x].height - terrainData[y-1][x].height) / 2;
            terrainData[y][x].slope = Math.sqrt(dx*dx + dy*dy);
            
            // Classify terrain type
            if (terrainData[y][x].slope < 0.1) {
              terrainData[y][x].type = 0; // plain
            } else if (terrainData[y][x].height < params.waterLevel + 0.2) {
              terrainData[y][x].type = 2; // valley
            }
          }
        }
    
        const scatteredRocks = [];
        const placedPositions = new Set();
        const adjustedRockCount = baseRockCount * (1 + params.rockPlacement.densityVariation);
    
        for (let i = 0; i < adjustedRockCount * 3; i++) {
          const x = Math.floor(Math.random() * (width - 4)) + 2;
          const y = Math.floor(Math.random() * (height - 4)) + 2;
          
          if (placedPositions.has(`${x},${y}`)) continue;
    
          const idx = (y * width + x) * 3;
          const currentHeight = positions[idx + 2];
          const { type } = terrainData[y][x];
    
          // Skip if too far from water level
          if (Math.abs(currentHeight - params.waterLevel) > 0.3) continue;
    
          // Adjust probability based on terrain type
          let densityMultiplier = 1;
          switch(type) {
            case 0: densityMultiplier = params.rockPlacement.plainDensity; break;
            case 2: densityMultiplier = params.rockPlacement.valleyDensity; break;
          }
    
          if (Math.random() > densityMultiplier * 0.5) continue;
    
          // Check if mountain base (has higher neighbors)
          let higherNeighbors = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (dx === 0 && dy === 0) continue;
              const nIdx = ((y + dy) * width + (x + dx)) * 3;
              if (positions[nIdx + 2] > currentHeight * 1.1) higherNeighbors++;
            }
          }
    
          if (higherNeighbors >= 1) {
            placedPositions.add(`${x},${y}`);
            scatteredRocks.push({
              position: [
                positions[idx],
                positions[idx + 2] + params.rockPlacement.yOffset,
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
    
            if (scatteredRocks.length >= adjustedRockCount) break;
          }
        }
    
        return scatteredRocks;
      }, [terrainGeometry, params]);
    
      const rockGeometry = useMemo(() => {
        // Start with octahedron (8 faces)
        const geom = new THREE.OctahedronGeometry(0.5, 
          Math.floor(params.rockPlacement.smoothness * 3) // More subdivisions for smoother rocks
        );
        
        // Apply controlled distortion
        const pos = geom.attributes.position;
        const originalPositions = pos.array.slice();
        const distortion = 0.3 * (1 - params.rockPlacement.smoothness); // Less distortion for smoother rocks
        
        for (let i = 0; i < pos.count; i++) {
          pos.setX(i, originalPositions[i*3] * (1 + (Math.random() * distortion - distortion/2)));
          pos.setY(i, originalPositions[i*3+1] * (1 + (Math.random() * distortion - distortion/2)));
          pos.setZ(i, originalPositions[i*3+2] * (1 + (Math.random() * distortion - distortion/2)));
        }
        
        geom.computeVertexNormals();
        return geom;
      }, [params.rockPlacement.smoothness]);
    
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

    function TreeScatter({ terrainGeometry }) {
      const trees = useMemo(() => {
        if (!terrainGeometry) return [];
    
        // Initialize all variables at the start
        const segmentsX = params.widthSegments;
        const segmentsY = params.heightSegments;
        const width = segmentsX + 1;  // Moved this up
        const height = segmentsY + 1; // Moved this up
        const positions = terrainGeometry.attributes.position.array;
        const baseTreeCount = Math.floor((params.width * params.height * params.maxTreesPerSquareMeter) / 100);
    
        // Initialize terrain data array with proper dimensions
        const terrainData = Array.from({ length: height }, () => 
          Array.from({ length: width }, () => ({
            height: 0,
            slope: 0,
            type: 'plain'
          }))
        );
        // First pass: set heights
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            const idx = (y * width + x) * 3;
            terrainData[y][x].height = positions[idx + 2];
          }
        }
    
        // Second pass: calculate slopes and classify terrain
        for (let y = 1; y < height - 1; y++) {
          for (let x = 1; x < width - 1; x++) {
            const dx = (terrainData[y][x+1].height - terrainData[y][x-1].height) / 2;
            const dy = (terrainData[y+1][x].height - terrainData[y-1][x].height) / 2;
            const slope = Math.sqrt(dx*dx + dy*dy);
            terrainData[y][x].slope = slope;
    
            if (slope > 0.3) {
              terrainData[y][x].type = 'mountain';
            } else if (terrainData[y][x].height < params.waterLevel + 0.3) {
              terrainData[y][x].type = 'valley';
            }
          }
        }
    
        const treeClusters = [];
        const clusterCount = Math.ceil(baseTreeCount / 10);
        
        for (let c = 0; c < clusterCount; c++) {
          // Cluster placement logic remains the same
          let x, y, attempts = 0;
          while (attempts < 50) {
            x = Math.floor(Math.random() * (width - 10)) + 5;
            y = Math.floor(Math.random() * (height - 10)) + 5;
            
            if (terrainData[y][x].type !== 'mountain') break;
            attempts++;
          }
          
          if (attempts >= 50) continue;
    
          const clusterSize = 3 + Math.floor(Math.random() * 7);
          const clusterDensity = 0.2 + Math.random() * 0.8;
          const treesInCluster = Math.floor(clusterSize * clusterSize * clusterDensity);
          const terrainType = terrainData[y][x].type;
    
          let densityMultiplier = 1;
          switch(terrainType) {
            case 'valley': densityMultiplier = params.treeSettings.forestDensity; break;
            case 'plain': densityMultiplier = params.treeSettings.plainDensity; break;
            case 'mountain': densityMultiplier = params.treeSettings.mountainEdgeDensity; break;
          }
    
          for (let t = 0; t < treesInCluster * densityMultiplier; t++) {
            const offsetX = (Math.random() - 0.5) * clusterSize;
            const offsetY = (Math.random() - 0.5) * clusterSize;
            const clusterX = Math.floor(x + offsetX);
            const clusterY = Math.floor(y + offsetY);
            
            if (clusterX < 2 || clusterX >= width - 2 || clusterY < 2 || clusterY >= height - 2) continue;
            
            const idx = (clusterY * width + clusterX) * 3;
            const currentHeight = positions[idx + 2];
            
            if (currentHeight < params.waterLevel || terrainData[clusterY][clusterX].slope > 0.4) continue;
    
            const height = params.treeSettings.baseHeight + 
                          (Math.random() - 0.5) * params.treeSettings.heightVariation;
            const width = params.treeSettings.baseWidth + 
                         (Math.random() - 0.5) * params.treeSettings.widthVariation;
            
            const trunkColor = new THREE.Color(params.treeSettings.trunkColor)
              .offsetHSL(0, 0, (Math.random() - 0.5) * params.treeSettings.colorVariation);
            const foliageColor = new THREE.Color(params.treeSettings.foliageColor)
              .offsetHSL(0, 0, (Math.random() - 0.5) * params.treeSettings.colorVariation);
    
            treeClusters.push({
              position: [
                positions[idx],
                positions[idx + 2],
                -positions[idx + 1]
              ],
              rotation: [0, Math.random() * Math.PI * 2, 0],
              scale: [width, height, width],
              trunkColor,
              foliageColor
            });
          }
        }
    
        return treeClusters;
      }, [terrainGeometry, params]);
    
      return (
        <group>
          {trees.map((tree, i) => (
            <group key={i} position={tree.position} rotation={tree.rotation} scale={tree.scale}>
              <mesh castShadow receiveShadow>
                <cylinderGeometry args={[0.1, 0.15, 1, 8]} />
                <meshStandardMaterial color={tree.trunkColor} />
              </mesh>
              <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
                <coneGeometry args={[0.5, 1, 6]} />
                <meshStandardMaterial color={tree.foliageColor} />
              </mesh>
            </group>
          ))}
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
  <h3 style={{ color: '#9cdcfe', borderBottom: '1px solid #333', paddingBottom: '5px' }}>Rock Placement</h3>
<ParameterControl 
  label="Density Variation" 
  type="range" 
  min="0" 
  max="1" 
  step="0.1" 
  value={params.rockPlacement.densityVariation}
  onChange={v => handleParamChange('rockPlacement', {...params.rockPlacement, densityVariation: +v})}
/>
<ParameterControl 
  label="Vertical Offset" 
  type="range" 
  min="-0.5" 
  max="0.5" 
  step="0.01" 
  value={params.rockPlacement.yOffset}
  onChange={v => handleParamChange('rockPlacement', {...params.rockPlacement, yOffset: +v})}
/>
<ParameterControl 
  label="Shape Smoothness" 
  type="range" 
  min="0" 
  max="1" 
  step="0.1" 
  value={params.rockPlacement.smoothness}
  onChange={v => handleParamChange('rockPlacement', {...params.rockPlacement, smoothness: +v})}
/>
<ParameterControl 
  label="Valley Density" 
  type="range" 
  min="0" 
  max="3" 
  step="0.1" 
  value={params.rockPlacement.valleyDensity}
  onChange={v => handleParamChange('rockPlacement', {...params.rockPlacement, valleyDensity: +v})}
/>
<ParameterControl 
  label="Plain Density" 
  type="range" 
  min="0" 
  max="3" 
  step="0.1" 
  value={params.rockPlacement.plainDensity}
  onChange={v => handleParamChange('rockPlacement', {...params.rockPlacement, plainDensity: +v})}/>

  {/* Add this with your other parameter controls */}
<h3 style={{ color: '#9cdcfe', borderBottom: '1px solid #333', paddingBottom: '5px' }}>Trees</h3>
<ParameterControl 
  label="Enable Trees" 
  type="checkbox" 
  value={params.enableTrees}
  onChange={v => handleParamChange('enableTrees', v)} 
/>
<ParameterControl 
  label="Max Trees per Square Meter" 
  type="number"
  min="0"
  max="20"
  value={params.maxTreesPerSquareMeter}
  onChange={v => handleParamChange('maxTreesPerSquareMeter', +v)}
/>

<h4 style={{ color: '#9cdcfe', marginTop: '10px' }}>Tree Placement</h4>
<ParameterControl 
  label="Forest Density" 
  type="range" 
  min="0" 
  max="3" 
  step="0.1" 
  value={params.treeSettings.forestDensity}
  onChange={v => handleParamChange('treeSettings', {...params.treeSettings, forestDensity: +v})}
/>
<ParameterControl 
  label="Plain Density" 
  type="range" 
  min="0" 
  max="3" 
  step="0.1" 
  value={params.treeSettings.plainDensity}
  onChange={v => handleParamChange('treeSettings', {...params.treeSettings, plainDensity: +v})}
/>
<ParameterControl 
  label="Mountain Edge Density" 
  type="range" 
  min="0" 
  max="3" 
  step="0.1" 
  value={params.treeSettings.mountainEdgeDensity}
  onChange={v => handleParamChange('treeSettings', {...params.treeSettings, mountainEdgeDensity: +v})}
/>

<h4 style={{ color: '#9cdcfe', marginTop: '10px' }}>Tree Appearance</h4>
<ParameterControl 
  label="Base Height" 
  type="range" 
  min="0.5" 
  max="3" 
  step="0.1" 
  value={params.treeSettings.baseHeight}
  onChange={v => handleParamChange('treeSettings', {...params.treeSettings, baseHeight: +v})}
/>
<ParameterControl 
  label="Height Variation" 
  type="range" 
  min="0" 
  max="1" 
  step="0.1" 
  value={params.treeSettings.heightVariation}
  onChange={v => handleParamChange('treeSettings', {...params.treeSettings, heightVariation: +v})}
/>
<ParameterControl 
  label="Trunk Color" 
  type="color" 
  value={params.treeSettings.trunkColor}
  onChange={v => handleParamChange('treeSettings', {...params.treeSettings, trunkColor: v})}
/>
<ParameterControl 
  label="Foliage Color" 
  type="color" 
  value={params.treeSettings.foliageColor}
  onChange={v => handleParamChange('treeSettings', {...params.treeSettings, foliageColor: v})}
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
          {params.enableTrees && (
            <TreeScatter terrainGeometry={terrainGeometry} />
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