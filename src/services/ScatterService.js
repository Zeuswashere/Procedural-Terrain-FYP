// ScatterService.js
// Service for generating scatter masks and scatter points for procedural terrain scattering
// Inspired by modern approaches like GeoScatter

import { createImprovedNoise2D } from './TerrainGeneratorService';

/**
 * Generates a scatter mask based on the heightmap and parameters.
 * @param {Float32Array} heightmap - The heightmap data (flattened array).
 * @param {number} width - Width of the heightmap.
 * @param {number} height - Height of the heightmap.
 * @param {object} params - Scatter parameters.
 * @param {number} params.maskThreshold - Height threshold for mask (0-1).
 * @param {string} params.scatterOn - Terrain type to scatter on ('all', 'mountain', 'valley', 'plain').
 * @returns {Uint8Array} - Binary mask (1 = scatter, 0 = no scatter).
 */
export function generateScatterMask(heightmap, width, height, params) {
  const { maskThreshold = 0.5, scatterOn = 'all' } = params;
  const mask = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const h = heightmap[i];
    let inMask = false;
    switch (scatterOn) {
      case 'mountain':
        inMask = h > maskThreshold;
        break;
      case 'valley':
        inMask = h < maskThreshold * 0.5;
        break;
      case 'plain':
        inMask = h >= maskThreshold * 0.5 && h <= maskThreshold;
        break;
      default:
        inMask = h >= maskThreshold;
    }
    mask[i] = inMask ? 1 : 0;
  }
  return mask;
}

/**
 * GLSL snippet for scatter mask generation (for use in shaders)
 * @returns {string}
 */
export function scatterMaskGLSL() {
  return `
  // height: normalized height (0-1)
  // maskThreshold: uniform float
  // scatterOn: int (0=all, 1=mountain, 2=valley, 3=plain)
  bool scatterMask(float height, float maskThreshold, int scatterOn) {
    if (scatterOn == 1) return height > maskThreshold;
    if (scatterOn == 2) return height < maskThreshold * 0.5;
    if (scatterOn == 3) return height >= maskThreshold * 0.5 && height <= maskThreshold;
    return height >= maskThreshold;
  }
  `;
}

/**
 * Generates scatter points using Poisson Disk Sampling within the mask.
 * @param {Uint8Array} mask - Binary mask (1 = scatter, 0 = no scatter).
 * @param {number} width - Width of the mask.
 * @param {number} height - Height of the mask.
 * @param {object} params - Scatter parameters.
 * @param {number} params.density - Scatter density (0-1).
 * @param {number} params.seed - Random seed.
 * @param {number} params.pointRadius - Minimum grid distance between points.
 * @param {number} params.maxSlopeDeg - Maximum slope angle allowed for points in degrees.
 * @param {Float32Array} params.heightmap - Heightmap data.
 * @param {number} params.terrainWidth - Width of the terrain.
 * @param {number} params.terrainHeight - Height of the terrain.
 * @returns {Array<{x: number, y: number}>} - Array of scatter points (in grid coordinates).
 */
export function generateScatterPoints(mask, width, height, params) {
  const { density = 0.2, seed = 42, pointRadius = 2, maxSlopeDeg = 45, heightmap = null, terrainWidth = 10, terrainHeight = 10 } = params;
  const points = [];
  const minDist = Math.max(1, pointRadius); // Use user-specified minimum distance
  const rng = mulberry32(seed);

  // Simple Poisson Disk Sampling (grid-based, not true blue noise)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (mask[y * width + x] === 1 && rng() < density) {
        // Slope filtering (world-space angle in degrees)
        if (heightmap) {
          const idx = y * width + x;
          const h = heightmap[idx];
          let maxSlopeAngle = 0;
          const dxWorld = terrainWidth / (width - 1);
          const dyWorld = terrainHeight / (height - 1);
          const neighbors = [
            [x - 1, y, dxWorld], [x + 1, y, dxWorld],
            [x, y - 1, dyWorld], [x, y + 1, dyWorld]
          ];
          for (const [nx, ny, dist] of neighbors) {
            if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
              const nIdx = ny * width + nx;
              const nh = heightmap[nIdx];
              const dz = nh - h;
              const angleRad = Math.atan2(Math.abs(dz), dist);
              const angleDeg = angleRad * 180 / Math.PI;
              if (angleDeg > maxSlopeAngle) maxSlopeAngle = angleDeg;
            }
          }
          if (maxSlopeAngle > maxSlopeDeg) continue; // Skip if too steep
        }
        // Check minDist to previous points
        let tooClose = false;
        for (const pt of points) {
          const dx = pt.x - x;
          const dy = pt.y - y;
          if (dx * dx + dy * dy < minDist * minDist) {
            tooClose = true;
            break;
          }
        }
        if (!tooClose) {
          points.push({ x, y });
        }
      }
    }
  }
  return points;
}

// Simple seeded RNG
function mulberry32(a) {
  return function() {
    var t = a += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
}

/**
 * Example usage:
 * const mask = generateScatterMask(heightmap, width, height, params);
 * const points = generateScatterPoints(mask, width, height, params);
 */ 