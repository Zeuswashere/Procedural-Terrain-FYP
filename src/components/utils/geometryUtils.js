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

  return buildGeometryFromNode(outputNode, nodes, edges);
}
