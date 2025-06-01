import { createImprovedNoise2D, generateTerrain } from '../services/TerrainGeneratorService';
import { createTexturedTerrainMaterial, createWaterPlane } from '../services/TerrainMaterialService';
import { generateScatterMask, generatePoissonScatterPoints } from '../services/ScatterService';
import * as THREE from 'three';

self.onmessage = async (e) => {
  const { action, payload } = e.data;
  if (action === 'generate') {
    const { params } = payload;
    // Mesh generation
    const noise2D = createImprovedNoise2D(params.seed);
    const res = params.useExportResolution ? params.meshResolution : 512;
    const terrainParams = { ...params, frequency: 0.15, meshResolution: res };
    const { geometry } = generateTerrain(terrainParams, noise2D);
    geometry.computeVertexNormals();
    self.postMessage({ type: 'progress', progress: 0.4 });
    // Extract raw geometry data
    const posAttr = geometry.attributes.position.array;
    const normAttr = geometry.attributes.normal.array;
    const uvAttr = geometry.attributes.uv ? geometry.attributes.uv.array : new Float32Array(0);
    const idxAttr = geometry.index ? geometry.index.array : new Uint32Array(0);
    // Scatter generation
    const width = res + 1;
    const height = res + 1;
    const rawZ = new Float32Array(width * height);
    let minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < width * height; i++) {
      const z = posAttr[i * 3 + 2]; rawZ[i] = z;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
    const normMap = new Float32Array(width * height);
    for (let i = 0; i < rawZ.length; i++) {
      normMap[i] = (rawZ[i] - minZ) / (maxZ - minZ || 1);
    }
    const scatterLayers = Array.isArray(params.scatterLayers) ? params.scatterLayers : [];
    const scatterData = [];
    for (let i = 0; i < scatterLayers.length; i++) {
      const layer = scatterLayers[i];
      if (!layer.enabled) continue;
      const mask = generateScatterMask(normMap, width, height, { maskThreshold: layer.maskThreshold, scatterOn: layer.scatterOn });
      let pts = generatePoissonScatterPoints(mask, width, height, {
        density: layer.density,
        seed: layer.seed,
        pointRadius: layer.pointRadius,
        maxSlopeDeg: layer.maxSlopeDeg,
        heightmap: normMap,
        terrainWidth: params.size,
        terrainHeight: params.size
      });
      // world coords
      const worldPts = pts.map(pt => ({
        x: (pt.x / (width - 1) - 0.5) * params.size,
        y: (pt.y / (height - 1) - 0.5) * params.size,
        z: rawZ[pt.y * width + pt.x]
      }));
      scatterData.push({ layer, points: worldPts });
      self.postMessage({ type: 'progress', progress: 0.4 + 0.6 * ((i + 1) / scatterLayers.filter(l => l.enabled).length) });
    }
    // Send result (water plane will be recreated on main thread), transferring large buffers
    self.postMessage(
      {
        type: 'done',
        geometryData: {
          positions: posAttr,
          normals: normAttr,
          uvs: uvAttr,
          indices: idxAttr
        },
        scatterData
      },
      [posAttr.buffer, normAttr.buffer, uvAttr.buffer, idxAttr.buffer]
    );
  }
}; 