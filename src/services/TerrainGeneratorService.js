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

    // Handle fractional octaves
    const integerOctaves = Math.floor(params.octaves);
    const fractionalPart = params.octaves - integerOctaves;

    // Add directional bias for dune formation
    const windDirection = Math.PI / 4; // 45-degree wind direction
    const dirX = Math.cos(windDirection);
    const dirY = Math.sin(windDirection);
    
    // Project coordinates along wind direction for primary dune ridges
    const projectedDist = x * dirX + y * dirY;
    
    // Generate base dune pattern
    let dunePattern = Math.sin(projectedDist * currentFrequency * 2) * 0.5;
    // Add asymmetry to create steeper slip faces
    dunePattern = dunePattern > 0 ? Math.pow(dunePattern, 1.5) : Math.pow(Math.abs(dunePattern), 0.7) * -1;
    
    // Add varying heights and secondary features
    for(let o = 0; o < integerOctaves; o++) {
      let nx = x * currentFrequency;
      let ny = y * currentFrequency;

      // Add perpendicular variation for dune crests
      const perpDist = -x * dirY + y * dirX;
      const crestVariation = Math.sin(perpDist * currentFrequency * 0.5) * 0.3;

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
          // Align warping with wind direction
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
      
      // Modify noise to enhance dune characteristics
      sample = (sample + crestVariation) * (1 + Math.abs(dunePattern));
      
      if (params.ridged) {
        sample = params.ridgedOffset - Math.abs(sample);
        sample *= sample;
      }

      noiseValue += sample * currentAmplitude;
      amplitudeSum += currentAmplitude;
      currentAmplitude *= params.gain;
      currentFrequency *= params.lacunarity;
    }

    // Handle fractional octaves with dune characteristics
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
      
      // Apply same dune characteristics to fractional octave
      sample = (sample + crestVariation) * (1 + Math.abs(dunePattern));
      
      if (params.ridged) {
        sample = params.ridgedOffset - Math.abs(sample);
        sample *= sample;
      }

      noiseValue += sample * currentAmplitude * fractionalPart;
      amplitudeSum += currentAmplitude * fractionalPart;
    }

    // Apply final height adjustment with dune characteristics
    const finalHeight = (noiseValue / amplitudeSum * params.amplitude);
    positions[i * 3 + 2] = finalHeight;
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
      
      // eslint-disable-next-line default-case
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