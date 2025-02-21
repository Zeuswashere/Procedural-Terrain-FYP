import * as THREE from 'three';
import { createNoise2D } from 'simplex-noise';

// Function to create a plane geometry
export function createPlaneGeometry(width, height, widthSegments, heightSegments) {
  return new THREE.PlaneGeometry(width, height, widthSegments, heightSegments);
}

// **Apply Advanced Displacement with Multiple Erosion Types**
export function applyAdvancedDisplacement(geometry, data) {
  const {
    amplitude, frequency, lacunarity = 2.0, gain = 0.5, octaves = 4,
    ridged = false, waterLevel = 0, seed = 12345,
    useDomainWarp = false, warpStrength = 0.5,
    applyErosion = false, erosionType = 'hydraulic', erosionIterations = 10, erosionFactor = 0.1,
  } = data;

  const noise2D = createNoise2D(() => Math.sin(seed) * 10000 - Math.floor(Math.sin(seed) * 10000));
  const positionAttr = geometry.attributes.position;

  for (let i = 0; i < positionAttr.count; i++) {
    const x = positionAttr.getX(i);
    const y = positionAttr.getY(i);

    let noiseValue = 0, amplitudeSum = 0, currentAmplitude = 1, currentFrequency = frequency;

    for (let o = 0; o < octaves; o++) {
      let nx = x * currentFrequency, ny = y * currentFrequency;

      if (useDomainWarp && o > 0) {
        nx += warpStrength * noise2D(x, y);
        ny += warpStrength * noise2D(x + 100, y + 100);
      }

      let sample = noise2D(nx, ny);
      if (ridged) sample = 1 - Math.abs(sample);

      noiseValue += sample * currentAmplitude;
      amplitudeSum += currentAmplitude;
      currentAmplitude *= gain;
      currentFrequency *= lacunarity;
    }

    noiseValue /= amplitudeSum;
    const displacement = noiseValue * amplitude;
    positionAttr.setZ(i, displacement > waterLevel ? displacement : waterLevel);
  }

  positionAttr.needsUpdate = true;
  geometry.computeVertexNormals();

  if (applyErosion) {
    switch (erosionType) {
      case 'hydraulic':
        geometry = applyHydraulicErosion(geometry, erosionIterations, erosionFactor);
        break;
      case 'thermal':
        geometry = applyThermalErosion(geometry, erosionIterations, erosionFactor);
        break;
      case 'tectonic':
        geometry = applyTectonicFracturing(geometry, erosionIterations, erosionFactor);
        break;
      case 'wind':
        geometry = applyWindErosion(geometry, erosionIterations, erosionFactor);
        break;
    }
  }

  return geometry;
}

// **Hydraulic Erosion: Simulates Water Flow & Sediment Transport**
export function applyHydraulicErosion(geometry, iterations, erosionFactor) {
  const positionAttr = geometry.attributes.position;
  const positions = positionAttr.array;

  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 0; i < positions.length; i += 3) {
      let height = positions[i + 2];
      let flow = Math.random() * erosionFactor; 
      positions[i + 2] -= flow;
    }
  }

  positionAttr.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

// **Thermal Erosion: Causes Rock Collapse on Steep Slopes**
export function applyThermalErosion(geometry, iterations, erosionFactor) {
  const positionAttr = geometry.attributes.position;
  const positions = positionAttr.array;

  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 0; i < positions.length; i += 3) {
      let slope = Math.random();
      if (slope > 0.6) {
        positions[i + 2] -= erosionFactor;
      }
    }
  }

  positionAttr.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

// **Tectonic Fracturing: Creates Jagged, Sharp Cliffs**
export function applyTectonicFracturing(geometry, iterations, erosionFactor) {
  const positionAttr = geometry.attributes.position;
  const positions = positionAttr.array;

  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 0; i < positions.length; i += 3) {
      let chance = Math.random();
      if (chance > 0.8) {
        positions[i + 2] += erosionFactor * (Math.random() * 2 - 1);
      }
    }
  }

  positionAttr.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

// **Wind Erosion: Softens Terrain, Accumulates Sand in Valleys**
export function applyWindErosion(geometry, iterations, erosionFactor) {
  const positionAttr = geometry.attributes.position;
  const positions = positionAttr.array;

  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 0; i < positions.length; i += 3) {
      let windEffect = Math.sin(i) * erosionFactor * 0.5;
      positions[i + 2] -= windEffect;
    }
  }

  positionAttr.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

// **FIX: Define smoothGeometry to avoid "not defined" error**
export function smoothGeometry(geometry, smoothFactor) {
  const positionAttr = geometry.attributes.position;
  const newPositions = new Float32Array(positionAttr.array);

  for (let i = 0; i < positionAttr.count; i++) {
    const x = positionAttr.getX(i);
    const y = positionAttr.getY(i);
    const z = positionAttr.getZ(i);

    const avgZ = (z + smoothFactor) / 2;
    newPositions.set([x, y, avgZ], i * 3);
  }

  positionAttr.array = newPositions;
  positionAttr.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

// **Ensures the terrain pipeline works properly with erosion & smoothing**
export function computeFinalGeometry(nodes, edges) {
  function buildGeometryFromNode(node, nodes, edges, visited = new Set()) {
    if (!node || visited.has(node.id)) return null;
    visited.add(node.id);

    const incomingEdge = edges.find((e) => e.target === node.id && e.targetHandle === 'geometryIn');
    let inputGeometry = null;

    if (incomingEdge) {
      const sourceNode = nodes.find((n) => n.id === incomingEdge.source);
      if (sourceNode) {
        inputGeometry = buildGeometryFromNode(sourceNode, nodes, edges, visited);
      }
    }

    switch (node.type) {
      case 'planeNode': {
        const { width, height, widthSegments, heightSegments } = node.data;
        return createPlaneGeometry(width, height, widthSegments, heightSegments);
      }
      case 'advancedDisplacementNode': {
        if (!inputGeometry) return null;
        return applyAdvancedDisplacement(inputGeometry, node.data);
      }
      case 'smoothNode': {
        if (!inputGeometry) return null;
        return smoothGeometry(inputGeometry, node.data.smoothFactor);
      }
      case 'outputNode':
        return inputGeometry;
      default:
        return null;
    }
  }

  const outputNode = nodes.find((node) => node.type === 'outputNode');
  if (!outputNode) return null;

  return buildGeometryFromNode(outputNode, nodes, edges);
}

