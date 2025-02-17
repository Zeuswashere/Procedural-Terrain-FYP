import * as THREE from 'three';
import { createNoise2D } from 'simplex-noise';

// Function to create a plane geometry
export function createPlaneGeometry(width, height, widthSegments, heightSegments) {
  return new THREE.PlaneGeometry(width, height, widthSegments, heightSegments);
}

// Apply advanced displacement to a geometry
export function applyAdvancedDisplacement(geometry, data) {
  const {
    amplitude,
    frequency,
    lacunarity = 2.0,
    gain = 0.5,
    octaves = 4,
    ridged = false,
    waterLevel = 0,
    seed = 12345, // Use the seed from the node's data
  } = data;

  // Create a custom random number generator based on the seed
  const random = (seed) => {
    let x = Math.sin(seed) * 10000;
    return x - Math.floor(x);
  };

  // Initialize the noise generator with the custom RNG
  const noise2D = createNoise2D(() => random(seed));

  const positionAttr = geometry.attributes.position;

  for (let i = 0; i < positionAttr.count; i++) {
    const x = positionAttr.getX(i);
    const y = positionAttr.getY(i);

    let noiseValue = 0;
    let amplitudeSum = 0;
    let currentAmplitude = 1;
    let currentFrequency = frequency;

    for (let o = 0; o < octaves; o++) {
      let nx = x * currentFrequency;
      let ny = y * currentFrequency;

      // Domain Warping
      if (o > 0) {
        const warp = 0.5;
        nx += warp * noise2D(x, y);
        ny += warp * noise2D(x + 100, y + 100);
      }

      let sample = noise2D(nx, ny);

      // Ridged Noise
      if (ridged) {
        sample = 1 - Math.abs(sample);
      }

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
  return geometry;
}

// Smooth geometry by averaging vertex positions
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

export function addVertexColors(geometry, config = {}) {
  const {
    waterLevel = 0.0,    // Match with the displacement's water level
    grassLevel = 0.2,    
    mountainBaseLevel = 0.4,  
    mountainLevel = 0.6,     
    peakLevel = 0.8,        
    slopeLowThreshold = 0.2,
    slopeHighThreshold = 0.8,
    waterColor = new THREE.Color(0x0077be),     // Bright blue water
    grassColor = new THREE.Color(0x7CFC00),     // LawnGreen
    mountainBaseColor = new THREE.Color(0xDEB887),
    mountainMiddleColor = new THREE.Color(0xE3B778),
    peakColor = new THREE.Color(0xFFFFFF),      
    steepColor = new THREE.Color(0xBEB2A4),     
    snowLineHeight = 0.7     
  } = config;

  geometry.computeVertexNormals();
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const colors = new Float32Array(positions.count * 3);
  const colorAttribute = new THREE.BufferAttribute(colors, 3);

  // Calculate height range and slopes
  let minHeight = Infinity;
  let maxHeight = -Infinity;
  const slopes = new Float32Array(positions.count);
  const up = new THREE.Vector3(0, 0, 1);

  for (let i = 0; i < positions.count; i++) {
    const height = positions.getZ(i);
    minHeight = Math.min(minHeight, height);
    maxHeight = Math.max(maxHeight, height);
    
    const normal = new THREE.Vector3(
      normals.getX(i),
      normals.getY(i),
      normals.getZ(i)
    );
    slopes[i] = Math.acos(Math.abs(normal.dot(up)));
  }

  const heightRange = maxHeight - minHeight;
  const absoluteWaterLevel = waterLevel;

  for (let i = 0; i < positions.count; i++) {
    const rawHeight = positions.getZ(i);
    const height = (rawHeight - minHeight) / heightRange;
    const slope = slopes[i];

    let baseColor = new THREE.Color();
    
    if (rawHeight <= absoluteWaterLevel) {
      baseColor.copy(waterColor);
    } else if (height < grassLevel && slope < slopeLowThreshold) {
      baseColor.copy(grassColor);
    } else {
      if (slope > slopeLowThreshold) {
        const slopeT = Math.min((slope - slopeLowThreshold) / (slopeHighThreshold - slopeLowThreshold), 1);
        baseColor.lerpColors(mountainBaseColor, mountainMiddleColor, slopeT * 0.5);
      } else {
        const t = (height - grassLevel) / (mountainBaseLevel - grassLevel);
        baseColor.lerpColors(grassColor, mountainBaseColor, t);
      }
      
      if (height > mountainLevel) {
        const t = Math.min((height - mountainLevel) / (peakLevel - mountainLevel), 1);
        baseColor.lerpColors(mountainMiddleColor, peakColor, t);
      }
    }

    let finalColor = baseColor;
    if (rawHeight > absoluteWaterLevel && slope > slopeLowThreshold) {
      const slopeFactor = Math.min((slope - slopeLowThreshold) / (slopeHighThreshold - slopeLowThreshold), 1);
      finalColor = new THREE.Color().lerpColors(baseColor, mountainBaseColor, slopeFactor * 0.4);
    }

    if (rawHeight > absoluteWaterLevel && height > snowLineHeight && slope < slopeLowThreshold * 1.5) {
      const snowFactor = Math.min((height - snowLineHeight) / (1 - snowLineHeight), 1)
        * Math.pow(1 - slope / (slopeLowThreshold * 1.5), 2);
      finalColor.lerp(peakColor, snowFactor);
    }

    colorAttribute.setXYZ(i, finalColor.r, finalColor.g, finalColor.b);
  }

  geometry.setAttribute('color', colorAttribute);
  return geometry;
}

export function computeFinalGeometry(nodes, edges) {
  // Helper to traverse and build geometry from a node
  function buildGeometryFromNode(node, nodes, edges, visited = new Set()) {
    if (!node || visited.has(node.id)) return null;
    visited.add(node.id);

    const incomingEdge = edges.find(
      (e) => e.target === node.id && e.targetHandle === 'geometryIn'
    );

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
        const processedGeometry = applyAdvancedDisplacement(inputGeometry, node.data);
        return processedGeometry;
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

  const finalGeometry = buildGeometryFromNode(outputNode, nodes, edges);
  
  if (finalGeometry) {
    // Add vertex colors based on height and slope
    addVertexColors(finalGeometry, {
      waterLevel: nodes.find(n => n.type === 'advancedDisplacementNode')?.data?.waterLevel || 0,
      grassLevel: 0.2,
      mountainBaseLevel: 0.4,
      mountainLevel: 0.6,
      peakLevel: 0.8,
      slopeLowThreshold: 0.2,
      slopeHighThreshold: 0.8,
      waterColor: new THREE.Color(0x0077be),
      grassColor: new THREE.Color(0x7CFC00),
      mountainBaseColor: new THREE.Color(0xDEB887),
      mountainMiddleColor: new THREE.Color(0xE3B778),
      peakColor: new THREE.Color(0xFFFFFF),
      steepColor: new THREE.Color(0xBEB2A4),
      snowLineHeight: 0.7
    });
  }

  return finalGeometry;
}