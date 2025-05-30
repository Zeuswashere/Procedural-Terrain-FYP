import * as THREE from 'three';
import { Noise } from 'noisejs';
import Alea from 'alea';
import WorleyNoise from 'worley-noise';

export const createImprovedNoise2D = (seed) => {
  const prng = Alea(seed);
  
  return (x, y, frequency = 1.0) => {
    const scaledFreq = Math.pow(frequency, 0.85);
    return prng();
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
  const meshResolution = params.meshResolution || 512;
  const geometry = new THREE.PlaneGeometry(
    params.width,
    params.height,
    meshResolution,
    meshResolution
  );
  const positionAttr = geometry.attributes.position;
  const positions = positionAttr.array;
  const width = meshResolution + 1;
  const height = meshResolution + 1;

  // --- Improved Multi-Noise Heightmap Routine ---
  const prng = Alea(params.seed);
  const noise = new Noise(prng());
  // Use noisejs for proper 2D Perlin and Simplex
  function simplex2(x, y) { return noise.simplex2(x, y); }
  function perlin2(x, y) { return noise.perlin2(x, y); }
  // Worley noise instance, more points for more natural look
  const worley = new WorleyNoise({ numPoints: 32, seed: Math.floor(params.seed), dim: 2 });

  const windDirection = params.windDirection || Math.PI / 4;
  const dirX = Math.cos(windDirection);
  const dirY = Math.sin(windDirection);
  const octaves = params.octaves || 6;
  const ridgedOffset = params.ridgedOffset || 0.5;
  const gain = params.gain || 0.5;
  const lacunarity = params.lacunarity || 2.0;
  const amplitude = params.amplitude || 1.0;
  const domainWarpStrength = params.domainWarpStrength || 0.35; // more natural default
  const domainWarpFreq = params.domainWarpFreq || 0.08; // more natural default

  // Precompute heightmap
  const heightmap = new Float32Array(width * height);
  for (let iy = 0; iy < height; iy++) {
    for (let ix = 0; ix < width; ix++) {
      // Map grid to world coordinates
      const x = (ix / (width - 1) - 0.5) * params.width;
      const y = (iy / (height - 1) - 0.5) * params.height;
      let h = 0;
      let amp = 1;
      let freq = params.frequency || 0.15;
      for (let o = 0; o < octaves; o++) {
        // Domain warp: warp coordinates by lower-freq noise, aligned to windDirection
        const warpFreq = domainWarpFreq * Math.pow(lacunarity, o);
        const warpAmp = domainWarpStrength * amp;
        const warpX = simplex2(x * warpFreq, y * warpFreq) * warpAmp * dirX;
        const warpY = simplex2(x * warpFreq + 100, y * warpFreq + 100) * warpAmp * dirY;
        const wx = x + warpX;
        const wy = y + warpY;
        // Sample noises
        let vSimplex = simplex2(wx * freq, wy * freq);
        let vPerlin = perlin2(wx * freq, wy * freq);
        // Worley: use normalized coordinates in [0,1]
        let vWorley = worley.getEuclidean({ x: (wx / params.width + 0.5), y: (wy / params.height + 0.5) }, 1);
        vWorley = 1.0 - 2.0 * vWorley;
        // Ridge transform
        vSimplex = ridgedOffset - Math.abs(vSimplex); vSimplex *= vSimplex;
        vPerlin = ridgedOffset - Math.abs(vPerlin); vPerlin *= vPerlin;
        vWorley = ridgedOffset - Math.abs(vWorley); vWorley *= vWorley;
        // Combine
        let v = (vSimplex + vPerlin + vWorley) / 3;
        // Micro-detail
        const micro = simplex2(wx * freq * 4, wy * freq * 4) * 0.1;
        v += micro;
        h += v * amp;
        amp *= gain;
        freq *= lacunarity;
      }
      heightmap[iy * width + ix] = h * amplitude;
    }
  }
  // Write to geometry
  for (let i = 0; i < positionAttr.count; i++) {
    const ix = i % width;
    const iy = Math.floor(i / width);
    positions[i * 3 + 2] = heightmap[iy * width + ix];
  }

  // --- Step 1: Slope Map ---
  const slopeMap = new Float32Array(width * height);
  const dx = params.width / (width - 1);
  const dy = params.height / (height - 1);
  for (let iy = 1; iy < height - 1; iy++) {
    for (let ix = 1; ix < width - 1; ix++) {
      const idx = iy * width + ix;
      const dzdx = (heightmap[iy * width + (ix + 1)] - heightmap[iy * width + (ix - 1)]) / (2 * dx);
      const dzdy = (heightmap[(iy + 1) * width + ix] - heightmap[(iy - 1) * width + ix]) / (2 * dy);
      slopeMap[idx] = Math.sqrt(dzdx * dzdx + dzdy * dzdy);
    }
  }
  // Edge cells: copy nearest valid value
  for (let ix = 0; ix < width; ix++) {
    slopeMap[ix] = slopeMap[width + ix]; // top row
    slopeMap[(height - 1) * width + ix] = slopeMap[(height - 2) * width + ix]; // bottom row
  }
  for (let iy = 0; iy < height; iy++) {
    slopeMap[iy * width] = slopeMap[iy * width + 1]; // left col
    slopeMap[iy * width + (width - 1)] = slopeMap[iy * width + (width - 2)]; // right col
  }

  // --- Step 2: Curvature Map ---
  const curvatureMap = new Float32Array(width * height);
  for (let iy = 1; iy < height - 1; iy++) {
    for (let ix = 1; ix < width - 1; ix++) {
      const idx = iy * width + ix;
      const zc = heightmap[idx];
      const zx1 = heightmap[iy * width + (ix + 1)];
      const zx0 = heightmap[iy * width + (ix - 1)];
      const zy1 = heightmap[(iy + 1) * width + ix];
      const zy0 = heightmap[(iy - 1) * width + ix];
      // Discrete Laplacian (second derivative)
      curvatureMap[idx] = (zx1 + zx0 + zy1 + zy0 - 4 * zc) / (dx * dx);
    }
  }
  // Edge cells: copy nearest valid value
  for (let ix = 0; ix < width; ix++) {
    curvatureMap[ix] = curvatureMap[width + ix]; // top row
    curvatureMap[(height - 1) * width + ix] = curvatureMap[(height - 2) * width + ix]; // bottom row
  }
  for (let iy = 0; iy < height; iy++) {
    curvatureMap[iy * width] = curvatureMap[iy * width + 1]; // left col
    curvatureMap[iy * width + (width - 1)] = curvatureMap[iy * width + (width - 2)]; // right col
  }

  // --- Step 3: Flow Accumulation Map ---
  const flowMap = new Float32Array(width * height);
  // Initialize each cell with 1 (itself)
  for (let i = 0; i < flowMap.length; i++) flowMap[i] = 1;
  // Precompute downslope neighbor for each cell
  const downslope = new Int32Array(width * height);
  for (let iy = 0; iy < height; iy++) {
    for (let ix = 0; ix < width; ix++) {
      const idx = iy * width + ix;
      let minZ = heightmap[idx];
      let minIdx = idx;
      // 8-connected neighbors
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = ix + dx;
          const ny = iy + dy;
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          const nIdx = ny * width + nx;
          if (heightmap[nIdx] < minZ) {
            minZ = heightmap[nIdx];
            minIdx = nIdx;
          }
        }
      }
      downslope[idx] = minIdx;
    }
  }
  // Topological sort: process from lowest to highest
  const indices = Array.from({length: width * height}, (_, i) => i);
  indices.sort((a, b) => heightmap[a] - heightmap[b]);
  for (let i = 0; i < indices.length; i++) {
    const idx = indices[i];
    const ds = downslope[idx];
    if (ds !== idx) flowMap[ds] += flowMap[idx];
  }

  // Edge blend (as before)
  for (let i = 0; i < positionAttr.count; i++) {
    const x = positionAttr.getX(i);
    const y = positionAttr.getY(i);
    const gridX = Math.round((x + params.width / 2) / (params.width / meshResolution));
    const gridY = Math.round((y + params.height / 2) / (params.height / meshResolution));
    const margin = 1;
    const edgeDist = Math.min(gridX, gridY, width - 1 - gridX, height - 1 - gridY);
    if (edgeDist < margin) {
      const t = edgeDist / margin;
      const orig = positions[i * 3 + 2];
      positions[i * 3 + 2] = orig * t;
    }
  }
  // Erosion and smoothing (as before)
  if (params.applyErosion) {
    applyErosion(positions, width, height, params, (done, total) => {
      if (done === total) {
        positionAttr.needsUpdate = true;
        geometry.computeVertexNormals();
        return { geometry, slopeMap, curvatureMap, flowMap };
      }
    });
  }
  if (params.applySmoothing) {
    applySmoothing(positions, width, height, params);
  }
  positionAttr.needsUpdate = true;
  geometry.computeVertexNormals();
  // Return geometry, slopeMap, curvatureMap, and flowMap for further use
  return { geometry, slopeMap, curvatureMap, flowMap };
};

// Standalone, robust thermal erosion loop
function thermalErosionPass(heights, width, height, nPasses, talusAngle, erosionFactor) {
  const nCells = width * height;
  const temp = new Float32Array(nCells);
  for (let pass = 0; pass < nPasses; pass++) {
    temp.set(heights);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        const center = heights[idx];
        let totalExcess = 0;
        let deltas = [];
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = x + dx;
            const ny = y + dy;
            const nIdx = ny * width + nx;
            const neighbor = heights[nIdx];
            const dist = Math.sqrt(dx * dx + dy * dy);
            const slope = (center - neighbor) / dist;
            if (slope > talusAngle) {
              deltas.push({ nIdx, slope, dist });
              totalExcess += slope - talusAngle;
            }
          }
        }
        if (totalExcess > 0) {
          for (const { nIdx, slope, dist } of deltas) {
            const amount = erosionFactor * (slope - talusAngle) / totalExcess;
            const mass = amount * dist;
            temp[idx] -= mass;
            temp[nIdx] += mass;
          }
        }
      }
    }
    heights.set(temp);
  }
}

// Main erosion entry point: supports thermal, hydraulic, or both
const applyErosion = (positions, width, height, params, onProgress) => {
  const nCells = width * height;
  const heights = new Float32Array(nCells);
  for (let i = 0; i < nCells; i++) heights[i] = positions[i * 3 + 2];
  if (params.erosionType === 'thermal' || params.erosionType === 'both') {
    thermalErosionPass(
      heights,
      width,
      height,
      params.erosionIterations || 30,
      params.talusAngle || 0.05,
      params.erosionFactor || 0.1
    );
  }
  if (params.erosionType === 'hydraulic' || params.erosionType === 'both') {
    // Run hydraulic erosion for hydraulicPasses batches
    let pass = 0;
    function runNextHydraulicPass() {
      if (pass >= (params.hydraulicPasses || 1)) {
        for (let i = 0; i < nCells; i++) positions[i * 3 + 2] = heights[i];
        if (onProgress) onProgress(1, 1); // done
        return;
      }
      runHydraulicErosionBatched(
        heights,
        width,
        height,
        params,
        (done, total) => {
          if (onProgress) onProgress(pass + done / total, (params.hydraulicPasses || 1));
          if (done === total) {
            pass++;
            runNextHydraulicPass();
          }
        }
      );
    }
    runNextHydraulicPass();
    return; // async, will write back when done
  }
  for (let i = 0; i < nCells; i++) positions[i * 3 + 2] = heights[i];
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

// Hydraulic erosion droplet simulator (batched, pure JS)
export function runHydraulicErosionBatched(heightmap, width, height, params, onProgress) {
  const dropCount = params.dropCount || 50000;
  const maxSteps = params.maxDropletSteps || 60;
  const batchSize = params.batchSize || 1000;
  const inertia = params.inertia || 0.05;
  const gravity = params.gravity || 4.0;
  const minWater = params.minWater || 0.01;
  const evaporate = params.evaporation || 0.01;
  const capacityFactor = params.capacityFactor || 4.0;
  const depositSpeed = params.depositSpeed || 0.3;
  const erodeSpeed = params.erodeSpeed || 0.3;
  const initialWater = params.initialWater || 1.0;
  const initialSpeed = params.initialSpeed || 1.0;
  const minHeight = 0; // base level, never go below this

  let dropletIndex = 0;
  function processBatch() {
    const end = Math.min(dropletIndex + batchSize, dropCount);
    for (; dropletIndex < end; dropletIndex++) {
      // Initialize droplet
      let x = Math.random() * (width - 2) + 1;
      let y = Math.random() * (height - 2) + 1;
      let vx = 0, vy = 0;
      let water = initialWater;
      let speed = initialSpeed;
      let sediment = 0;
      for (let step = 0; step < maxSteps; step++) {
        // Bilinear sample height and gradient
        const xi = Math.floor(x), yi = Math.floor(y);
        const xf = x - xi, yf = y - yi;
        const idx = yi * width + xi;
        // Heights at corners
        const h00 = heightmap[idx];
        const h10 = heightmap[idx + 1];
        const h01 = heightmap[idx + width];
        const h11 = heightmap[idx + width + 1];
        // Bilinear height
        const h0 = h00 * (1 - xf) + h10 * xf;
        const h1 = h01 * (1 - xf) + h11 * xf;
        const heightHere = h0 * (1 - yf) + h1 * yf;
        // Gradient (central diff)
        const gradX = ((h10 - h00) * (1 - yf) + (h11 - h01) * yf);
        const gradY = ((h01 - h00) * (1 - xf) + (h11 - h10) * xf);
        // Update velocity
        vx = vx * inertia - gradX * (1 - inertia);
        vy = vy * inertia - gradY * (1 - inertia);
        // Normalize velocity
        const vLen = Math.sqrt(vx * vx + vy * vy);
        if (vLen === 0) break;
        vx /= vLen; vy /= vLen;
        // Move
        x += vx;
        y += vy;
        if (x < 1 || x >= width - 2 || y < 1 || y >= height - 2) break;
        // New height
        const xi2 = Math.floor(x), yi2 = Math.floor(y);
        const idx2 = yi2 * width + xi2;
        const h00_2 = heightmap[idx2];
        const h10_2 = heightmap[idx2 + 1];
        const h01_2 = heightmap[idx2 + width];
        const h11_2 = heightmap[idx2 + width + 1];
        const xf2 = x - xi2, yf2 = y - yi2;
        const h0_2 = h00_2 * (1 - xf2) + h10_2 * xf2;
        const h1_2 = h01_2 * (1 - xf2) + h11_2 * xf2;
        const newHeight = h0_2 * (1 - yf2) + h1_2 * yf2;
        const deltaH = newHeight - heightHere;
        // If can't move downhill, deposit all sediment and stop
        if (deltaH >= 0) {
          heightmap[idx2] += sediment;
          if (heightmap[idx2] < minHeight) heightmap[idx2] = minHeight;
          break;
        }
        // Sediment capacity
        const capacity = Math.max(-deltaH * speed * water * capacityFactor, 0.01);
        // Erode or deposit
        if (sediment > capacity) {
          // Deposit
          const deposit = (sediment - capacity) * depositSpeed;
          heightmap[idx2] += deposit;
          if (heightmap[idx2] < minHeight) heightmap[idx2] = minHeight;
          sediment -= deposit;
        } else {
          // Erode, but never below minHeight and never more than maxErodeStep
          const maxErode = Math.max(0, heightmap[idx2] - minHeight);
          const maxErodeStep = Math.max(0.01, heightmap[idx2] * 0.2); // 20% of local height, or at least 0.01
          const erode = Math.min((capacity - sediment) * erodeSpeed, maxErode, maxErodeStep);
          heightmap[idx2] -= erode;
          if (heightmap[idx2] < minHeight) heightmap[idx2] = minHeight;
          sediment += erode;
        }
        // Update speed and water
        speed = Math.sqrt(speed * speed + deltaH * gravity);
        water *= (1 - evaporate);
        if (water < minWater) break;
      }
    }
    if (onProgress) onProgress(dropletIndex, dropCount);
    if (dropletIndex < dropCount) {
      setTimeout(processBatch, 0); // Pause for UI
    } else {
      // Final pass: clamp all heights to minHeight
      for (let i = 0; i < heightmap.length; i++) {
        if (!isFinite(heightmap[i]) || heightmap[i] < minHeight) heightmap[i] = minHeight;
      }
    }
  }
  processBatch();
} 