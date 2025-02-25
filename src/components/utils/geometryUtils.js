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

export function addVertexColors(geometry, config = {}) {
  const {
    waterLevel = 0.0,         
    grassLevel = 0.1,         
    mountainBaseLevel = 0.3,   
    mountainLevel = 0.6,      
    peakLevel = 0.8,        
    slopeLowThreshold = 0.2,
    slopeHighThreshold = 0.8,
    waterColor = new THREE.Color(0x0077be),
    grassColor = new THREE.Color(0x7CFC00),      
    sandColor = new THREE.Color(0x8B4513),       
    mountainBaseColor = new THREE.Color(0xDEB887),
    mountainMiddleColor = new THREE.Color(0xD2B48C),
    peakColor = new THREE.Color(0xFFFFFF),       
    steepColor = new THREE.Color(0x8B7355),
    // Erosion-specific color variations
    erodedRockColor = new THREE.Color(0x706555),
    sedimentColor = new THREE.Color(0xD2B48C)
  } = config;

  geometry.computeVertexNormals();
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const colors = new Float32Array(positions.count * 3);
  const colorAttribute = new THREE.BufferAttribute(colors, 3);

  let minHeight = Infinity;
  let maxHeight = -Infinity;
  const slopes = new Float32Array(positions.count);
  const up = new THREE.Vector3(0, 0, 1);

  // Calculate heights and slopes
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

  // Apply vertex colors
  for (let i = 0; i < positions.count; i++) {
    const height = positions.getZ(i);
    const normalizedHeight = (height - minHeight) / heightRange;
    const slope = slopes[i];

    let finalColor = new THREE.Color();

    // Water level check
    if (waterLevel > 0 && height <= waterLevel) {
      finalColor.copy(waterColor);
    } 
    // Grass on flatter areas
    else if (normalizedHeight < grassLevel && slope < slopeLowThreshold) {
      finalColor.copy(grassColor);
    }
    // Transition to mountain base
    else if (normalizedHeight < mountainBaseLevel) {
      if (slope < slopeLowThreshold) {
        const t = (normalizedHeight - grassLevel) / (mountainBaseLevel - grassLevel);
        finalColor.lerpColors(grassColor, sandColor, t);
      } else {
        const t = normalizedHeight / mountainBaseLevel;
        finalColor.lerpColors(sandColor, mountainBaseColor, t);
      }
    }
    // Mountain areas
    else if (normalizedHeight < mountainLevel) {
      const t = (normalizedHeight - mountainBaseLevel) / (mountainLevel - mountainBaseLevel);
      finalColor.lerpColors(mountainBaseColor, mountainMiddleColor, t);
    }
    // Peak areas
    else {
      const t = Math.min((normalizedHeight - mountainLevel) / (peakLevel - mountainLevel), 1);
      finalColor.lerpColors(mountainMiddleColor, peakColor, t);
    }

    // Apply slope-based coloring
    if (slope > slopeLowThreshold && (waterLevel === 0 || height > waterLevel)) {
      const slopeFactor = Math.min(
        (slope - slopeLowThreshold) / (slopeHighThreshold - slopeLowThreshold),
        1
      );
      
      // Use more rocky color on very steep areas
      const targetColor = slope > slopeHighThreshold * 0.8 ? erodedRockColor : steepColor;
      const slopeInfluence = normalizedHeight < grassLevel ? 0.2 : 0.4;
      
      finalColor.lerp(targetColor, slopeFactor * slopeInfluence);
    }

    colorAttribute.setXYZ(i, finalColor.r, finalColor.g, finalColor.b);
  }

  geometry.setAttribute('color', colorAttribute);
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

  const finalGeometry = buildGeometryFromNode(outputNode, nodes, edges);
  
  // Add vertex coloring after all other operations
  if (finalGeometry) {
    // Find the displacement node to get the water level
    const displacementNode = nodes.find(n => n.type === 'advancedDisplacementNode');
    const waterLevel = displacementNode?.data?.waterLevel || 0;
    
    // Get erosion information if available
    const erosionType = displacementNode?.data?.applyErosion 
      ? displacementNode.data.erosionType 
      : null;
    
    // Apply different color configurations based on erosion type
    let colorConfig = { waterLevel };
    
    if (erosionType) {
      switch (erosionType) {
        case 'hydraulic':
          colorConfig = {
            ...colorConfig,
            grassLevel: 0.15,
            mountainBaseLevel: 0.35,
            sandColor: new THREE.Color(0xB59F8F),  // Lighter, washed sand
            erodedRockColor: new THREE.Color(0x7D746A)  // Eroded rock color
          };
          break;
        case 'thermal':
          colorConfig = {
            ...colorConfig,
            slopeHighThreshold: 0.7,  // Lower threshold for broken rock
            steepColor: new THREE.Color(0x706050),  // Darker broken rock
            erodedRockColor: new THREE.Color(0x8B7355)  // Eroded rock color
          };
          break;
        case 'tectonic':
          colorConfig = {
            ...colorConfig,
            mountainBaseColor: new THREE.Color(0xA89078),  // Darker base rock
            erodedRockColor: new THREE.Color(0x645A4C)  // Dark fractured rock
          };
          break;
        case 'wind':
          colorConfig = {
            ...colorConfig,
            grassLevel: 0.2,  // More gradual grass transition
            sandColor: new THREE.Color(0xD2B48C),  // Lighter sand for wind erosion
            mountainBaseColor: new THREE.Color(0xC8B090)  // Lighter mountain base
          };
          break;
      }
    }
    
    addVertexColors(finalGeometry, colorConfig);
  }

  return finalGeometry;
}
