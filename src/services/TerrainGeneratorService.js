import * as THREE from 'three';
import { createNoise2D } from 'simplex-noise';
import Alea from 'alea';

export const createImprovedNoise2D = (seed) => {
  const prng = Alea(seed);
  const noise2D = createNoise2D(prng);
  
  return (x, y, frequency = 1.0) => {
    const scaledFreq = Math.pow(frequency, 0.85);
    return noise2D(x * scaledFreq, y * scaledFreq);
  };
};

export const createErosionKernel = (radius) => {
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
};

export const generateTerrain = (params, noise2D, erosionKernel) => {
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

  // Pre-calculate common values
  const windDirection = Math.PI / 4;
  const dirX = Math.cos(windDirection);
  const dirY = Math.sin(windDirection);
  const integerOctaves = Math.floor(params.octaves);
  const fractionalPart = params.octaves - integerOctaves;

  // Generate base noise with enhanced multi-scale approach
  for(let i = 0; i < positionAttr.count; i++) {
    const x = positionAttr.getX(i);
    const y = positionAttr.getY(i);
    
    let noiseValue = 0;
    let amplitudeSum = 0;
    let currentAmplitude = 1;
    let currentFrequency = params.frequency;

    // Project coordinates along wind direction for primary mountain ranges
    const projectedDist = x * dirX + y * dirY;
    
    // Enhanced mountain range formation
    let mountainPattern = Math.sin(projectedDist * currentFrequency * 2) * 0.5;
    // Add asymmetry to create steeper mountain faces
    mountainPattern = mountainPattern > 0 
      ? Math.pow(mountainPattern, 1.5) 
      : Math.pow(Math.abs(mountainPattern), 0.7) * -1;
    
    // Add varying heights and secondary features
    for(let o = 0; o < integerOctaves; o++) {
      let nx = x * currentFrequency;
      let ny = y * currentFrequency;

      // Add perpendicular variation for mountain crests
      const perpDist = -x * dirY + y * dirX;
      const crestVariation = Math.sin(perpDist * currentFrequency * 0.5) * 0.3;

      // Enhanced domain warping for more natural terrain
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
          // Align warping with wind direction for more natural mountain formation
          const alignedWarp = (warpX * dirX + warpY * dirY) * 1.5;
          nx += alignedWarp * params.warpStrength * currentFrequency;
          ny += alignedWarp * params.warpStrength * currentFrequency;
        } else {
          const warpStrength = params.warpStrength * currentFrequency;
          nx += noise2D(nx, ny) * warpStrength * dirX;
          ny += noise2D(nx + 100, ny + 100) * warpStrength * dirY;
        }
      }

      let sample = noise2D(nx, ny, currentFrequency);
      
      // Enhanced mountain characteristics
      sample = (sample + crestVariation) * (1 + Math.abs(mountainPattern));
      
      if (params.ridged) {
        sample = params.ridgedOffset - Math.abs(sample);
        sample *= sample;
      }

      // Add micro-terrain features
      if (o > 2) {
        const microScale = currentFrequency * 4;
        const microNoise = noise2D(nx * microScale, ny * microScale) * 0.1;
        sample += microNoise;
      }

      noiseValue += sample * currentAmplitude;
      amplitudeSum += currentAmplitude;
      currentAmplitude *= params.gain;
      currentFrequency *= params.lacunarity;
    }

    // Handle fractional octaves with enhanced mountain characteristics
    if (fractionalPart > 0) {
      let nx = x * currentFrequency;
      let ny = y * currentFrequency;

      // Add perpendicular variation for the fractional octave
      const perpDist = -x * dirY + y * dirX;
      const crestVariation = Math.sin(perpDist * currentFrequency * 0.5) * 0.3;

      if (params.useDomainWarp) {
        if (params.warpType === 'fractal') {
          let warpX = 0, warpY = 0;
          let amp = 1, freq = params.warpFrequency * currentFrequency;
          
          for (let i = 0; i < params.warpIterations; i++) {
            warpX += noise2D(nx * freq, ny * freq) * amp;
            warpY += noise2D(nx * freq + 100, ny * freq + 100) * amp;
            amp *= 0.5;
            freq *= 2;
          }
          const alignedWarp = (warpX * dirX + warpY * dirY) * 1.5;
          nx += alignedWarp * params.warpStrength * currentFrequency;
          ny += alignedWarp * params.warpStrength * currentFrequency;
        } else {
          const warpStrength = params.warpStrength * currentFrequency;
          nx += noise2D(nx, ny) * warpStrength * dirX;
          ny += noise2D(nx + 100, ny + 100) * warpStrength * dirY;
        }
      }

      let sample = noise2D(nx, ny, currentFrequency);
      
      // Apply same mountain characteristics to fractional octave
      sample = (sample + crestVariation) * (1 + Math.abs(mountainPattern));
      
      if (params.ridged) {
        sample = params.ridgedOffset - Math.abs(sample);
        sample *= sample;
      }

      // Add micro-terrain features to fractional octave
      const microScale = currentFrequency * 4;
      const microNoise = noise2D(nx * microScale, ny * microScale) * 0.1;
      sample += microNoise;

      noiseValue += sample * currentAmplitude * fractionalPart;
      amplitudeSum += currentAmplitude * fractionalPart;
    }

    // Apply final height adjustment with enhanced mountain characteristics
    const finalHeight = (noiseValue / amplitudeSum * params.amplitude);
    positions[i * 3 + 2] = finalHeight;
  }

  // After the main height generation loop, blend edge vertices to 0 height for a margin of 1 grid cell.
  for (let i = 0; i < positionAttr.count; i++) {
    const x = positionAttr.getX(i);
    const y = positionAttr.getY(i);
    const gridX = Math.round((x + params.width / 2) / (params.width / params.widthSegments));
    const gridY = Math.round((y + params.height / 2) / (params.height / params.heightSegments));
    const width = params.widthSegments + 1;
    const height = params.heightSegments + 1;
    const margin = 1;
    const edgeDist = Math.min(gridX, gridY, width - 1 - gridX, height - 1 - gridY);
    if (edgeDist < margin) {
      // Blend to 0 using smoothstep
      const t = edgeDist / margin;
      const orig = positions[i * 3 + 2];
      positions[i * 3 + 2] = orig * t;
    }
  }

  // Apply erosion if enabled
  if (params.applyErosion) {
    applyErosion(positions, width, height, params, erosionKernel);
  }

  // Apply smoothing if enabled
  if (params.applySmoothing) {
    applySmoothing(positions, width, height, params);
  }

  positionAttr.needsUpdate = true;
  geometry.computeVertexNormals();
  
  return geometry;
};

const applyErosion = (positions, width, height, params, erosionKernel) => {
  const tempPositions = new Float32Array(positions);
  const waterMap = new Float32Array(positions.length / 3);
  const sedimentMap = new Float32Array(positions.length / 3);
  const velocityMap = new Float32Array(positions.length / 3);
  
  // Initialize water and sediment maps
  for (let i = 0; i < waterMap.length; i++) {
    waterMap[i] = 0.0;
    sedimentMap[i] = 0.0;
    velocityMap[i] = 0.0;
  }

  // Enhanced erosion simulation with more visible effects
  for (let iter = 0; iter < params.erosionIterations; iter++) {
    // Simulate rainfall with increased intensity
    for (let i = 0; i < waterMap.length; i++) {
      waterMap[i] += (params.rainRate || 0.01) * 2.0; // Doubled rainfall
    }

    // Process each cell
    for (let i = 0; i < positions.length; i += 3) {
      const x = (i / 3) % width;
      const y = Math.floor((i / 3) / width);
      
      if (x < params.erosionRadius || x >= width - params.erosionRadius || 
          y < params.erosionRadius || y >= height - params.erosionRadius) continue;
          
      const centerIdx = y * width + x;
      const centerZ = positions[centerIdx * 3 + 2];
      
      // Calculate height differences and slopes with enhanced sensitivity
      let maxSlope = 0;
      let flowDir = { x: 0, y: 0 };
      let totalDiff = 0;
      let totalWeight = 0;
      
      // Enhanced slope calculation with 8-directional flow
      const directions = [
        {x: -1, y: -1}, {x: 0, y: -1}, {x: 1, y: -1},
        {x: -1, y: 0},                 {x: 1, y: 0},
        {x: -1, y: 1},  {x: 0, y: 1},  {x: 1, y: 1}
      ];
      
      for (const dir of directions) {
        const nx = x + dir.x;
        const ny = y + dir.y;
        if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
        
        const nIdx = ny * width + nx;
        const nZ = positions[nIdx * 3 + 2];
        const heightDiff = centerZ - nZ;
        const dist = Math.sqrt(dir.x * dir.x + dir.y * dir.y);
        const slope = heightDiff / dist;
        
        if (slope > maxSlope) {
          maxSlope = slope;
          flowDir = dir;
        }
        
        totalDiff += heightDiff;
        totalWeight += 1;
      }
      
      const avgDiff = totalDiff / totalWeight;
      
      // Enhanced erosion types with more visible effects
      switch(params.erosionType) {
        case 'hydraulic': {
          // Calculate water flow with increased impact
          const waterAmount = waterMap[centerIdx];
          const velocity = velocityMap[centerIdx];
          
          // Enhanced erosion based on water amount and velocity
          if (waterAmount > 0 && maxSlope > 0) {
            // Increased erosion factor for more visible effects
            const erosionAmount = Math.min(
              waterAmount * velocity * params.erosionFactor * 3.0,
              maxSlope * params.erosionFactor * 2.0
            );
            
            // Update height and sediment with more dramatic changes
            tempPositions[centerIdx * 3 + 2] -= erosionAmount;
            sedimentMap[centerIdx] += erosionAmount;
            
            // Enhanced water flow
            const flowAmount = waterAmount * 0.2; // Increased flow rate
            const targetIdx = (y + flowDir.y) * width + (x + flowDir.x);
            waterMap[targetIdx] += flowAmount;
            waterMap[centerIdx] -= flowAmount;
            
            // More dynamic velocity changes
            velocityMap[centerIdx] = Math.max(0, velocity - 0.05);
            velocityMap[targetIdx] = Math.min(1, velocity + maxSlope * 0.2);
          }
          break;
        }
        
        case 'thermal': {
          if (avgDiff > 0.05) { // Lowered threshold for more visible effects
            // Enhanced thermal erosion with more dramatic changes
            const thermalFactor = params.erosionFactor * (1 - Math.exp(-avgDiff * 2.0));
            const erosionAmount = thermalFactor * 1.0; // Doubled effect
            
            tempPositions[centerIdx * 3 + 2] -= erosionAmount;
            
            // More pronounced material distribution
            for (const {x: dx, y: dy, weight} of erosionKernel) {
              if (dx === 0 && dy === 0) continue;
              const nIdx = (y + dy) * width + (x + dx);
              tempPositions[nIdx * 3 + 2] += erosionAmount * (weight / totalWeight) * 1.5;
            }
          }
          break;
        }
        
        case 'tectonic': {
          if (Math.random() > 0.95) { // Increased frequency
            // More dramatic tectonic movement
            const faultDirection = Math.random() > 0.5 ? 1 : -1;
            const displacement = faultDirection * params.erosionFactor * (1.0 + Math.random());
            
            // Enhanced fault line effect
            for (let dy = -params.erosionRadius; dy <= params.erosionRadius; dy++) {
              const ny = y + dy;
              if (ny < 0 || ny >= height) continue;
              
              const nIdx = ny * width + x;
              // More pronounced fault line
              const faultIntensity = 1 - Math.pow(Math.abs(dy) / params.erosionRadius, 2);
              tempPositions[nIdx * 3 + 2] += displacement * faultIntensity;
            }
          }
          break;
        }
        default: {
          throw new Error('Unknown erosion type');
        }
      }
    }
    
    // Update positions
    positions.set(tempPositions);
    
    // Slower evaporation for more sustained effects
    for (let i = 0; i < waterMap.length; i++) {
      waterMap[i] *= 0.98; // Reduced evaporation rate
    }
  }
};

const applySmoothing = (positions, width, height, params) => {
  const tempPositions = new Float32Array(positions);
  const smoothKernel = [
    {x: -1, y: -1, weight: 0.5}, {x: 0, y: -1, weight: 1}, {x: 1, y: -1, weight: 0.5},
    {x: -1, y: 0, weight: 1}, {x: 1, y: 0, weight: 1},
    {x: -1, y: 1, weight: 0.5}, {x: 0, y: 1, weight: 1}, {x: 1, y: 1, weight: 0.5}
  ];
  const kernelWeight = 6;
  
  for (let iter = 0; iter < params.smoothIterations; iter++) {
    for (let i = 0; i < positions.length; i += 3) {
      const x = (i / 3) % width;
      const y = Math.floor((i / 3) / width);
      let sum = positions[i + 2] * kernelWeight;
      let totalWeight = kernelWeight;
      for (const {x: dx, y: dy, weight} of smoothKernel) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
          const nIdx = (ny * width + nx) * 3 + 2;
          sum += positions[nIdx] * weight;
          totalWeight += weight;
        }
      }
      const avg = sum / (totalWeight);
      tempPositions[i + 2] = THREE.MathUtils.lerp(
        positions[i + 2],
        avg,
        params.smoothFactor
      );
    }
    positions.set(tempPositions);
  }
}; 