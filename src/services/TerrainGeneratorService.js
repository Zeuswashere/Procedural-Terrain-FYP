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
    
    positions.set(tempPositions);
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
      
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1) continue;
      
      let sum = positions[i + 2] * kernelWeight;
      
      for (const {x: dx, y: dy, weight} of smoothKernel) {
        const nIdx = (y + dy) * width + (x + dx);
        sum += positions[nIdx * 3 + 2] * weight;
      }
      
      const avg = sum / (kernelWeight * 2);
      tempPositions[i + 2] = THREE.MathUtils.lerp(
        positions[i + 2], 
        avg, 
        params.smoothFactor
      );
    }
    
    positions.set(tempPositions);
  }
}; 