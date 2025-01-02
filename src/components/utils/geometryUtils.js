import * as THREE from 'three';
import { createNoise2D } from 'simplex-noise';
/**
 * Function to create a plane geometry.
 */
export function createPlaneGeometry(width, height, widthSegments, heightSegments) {
  return new THREE.PlaneGeometry(width, height, widthSegments, heightSegments);
}

/**
 * Apply advanced displacement to a geometry.
 */
export function applyAdvancedDisplacement(geometry, data) {
  const { amplitude, frequency, ridgedFactor, waterLevel, seed } = data;

  // Create a 2D noise generator
  const noise2D = createNoise2D();

  const positionAttr = geometry.attributes.position;
  for (let i = 0; i < positionAttr.count; i++) {
    const x = positionAttr.getX(i);
    const y = positionAttr.getY(i);

    const noiseValue = noise2D(x * frequency, y * frequency);
    const displacement = noiseValue * amplitude;

    positionAttr.setZ(i, displacement > waterLevel ? displacement : waterLevel);
  }
  positionAttr.needsUpdate = true;

  geometry.computeVertexNormals();
  return geometry;
}

  
/**
 * Smooth geometry by averaging vertex positions.
 */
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

/**
 * Compute the final geometry by traversing the node graph.
 */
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

  const finalGeometry = buildGeometryFromNode(outputNode, nodes, edges);
  if (finalGeometry) {
    // Add vertex colors to the final geometry
    addVertexColors(finalGeometry);
  }

  return finalGeometry;
}


export function addVertexColors(geometry, config = {}) {
  const {
    waterLevel = -0.2,
    grassLevel = 0.1,
    mountainLevel = 0.4,
    peakLevel = 0.8,
    waterColor = new THREE.Color(0x0077be),
    sandColor = new THREE.Color(0xc2b280),
    grassColor = new THREE.Color(0x567d46),
    mountainColor = new THREE.Color(0x8b7355),
    peakColor = new THREE.Color(0xffffff)
  } = config;

  const positions = geometry.getAttribute('position');
  const colors = new Float32Array(positions.count * 3);
  const colorAttribute = new THREE.BufferAttribute(colors, 3);

  for (let i = 0; i < positions.count; i++) {
    const height = positions.getZ(i);
    let color = new THREE.Color();

    if (height < waterLevel) {
      color.copy(waterColor);
    } else if (height < grassLevel) {
      const t = (height - waterLevel) / (grassLevel - waterLevel);
      color.lerpColors(sandColor, grassColor, t);
    } else if (height < mountainLevel) {
      const t = (height - grassLevel) / (mountainLevel - grassLevel);
      color.lerpColors(grassColor, mountainColor, t);
    } else {
      const t = Math.min((height - mountainLevel) / (peakLevel - mountainLevel), 1);
      color.lerpColors(mountainColor, peakColor, t);
    }

    colorAttribute.setXYZ(i, color.r, color.g, color.b);
  }

  geometry.setAttribute('color', colorAttribute);
  return geometry;
}
