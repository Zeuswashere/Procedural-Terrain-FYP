import React, { useEffect, useRef, useState } from 'react';
import { Object3D, BufferGeometry, Float32BufferAttribute, Color, MeshStandardMaterial } from 'three';

// --- Curved Grass Blade Geometry ---
function createCurvedBladeGeometry({
  baseWidth = 0.03,
  tipWidth = 0.005,
  height = 0.4,
  bendAmount = 0.12,
  bendDirection = 0,
  segments = 5
}) {
  const positions = [];
  const normals = [];
  const indices = [];
  let vertexCount = 0;
  // Generate vertices along the blade
  for (let i = 0; i < segments; i++) {
    const t0 = i / segments;
    const t1 = (i + 1) / segments;
    const y0 = t0 * height;
    const y1 = t1 * height;
    const width0 = baseWidth * (1 - t0) + tipWidth * t0;
    const width1 = baseWidth * (1 - t1) + tipWidth * t1;
    // Curve: offset x by bendAmount * (t^2) in bendDirection
    const curve0 = bendAmount * Math.pow(t0, 2);
    const curve1 = bendAmount * Math.pow(t1, 2);
    const dx0 = Math.cos(bendDirection) * curve0;
    const dz0 = Math.sin(bendDirection) * curve0;
    const dx1 = Math.cos(bendDirection) * curve1;
    const dz1 = Math.sin(bendDirection) * curve1;
    // Two vertices per segment (left/right)
    positions.push(-width0 / 2 + dx0, y0, dz0);
    positions.push(width0 / 2 + dx0, y0, dz0);
    positions.push(-width1 / 2 + dx1, y1, dz1);
    positions.push(width1 / 2 + dx1, y1, dz1);
    // Normals (approximate as up)
    for (let j = 0; j < 4; j++) normals.push(0, 1, 0);
    // Indices (two triangles per quad)
    indices.push(vertexCount, vertexCount + 1, vertexCount + 2);
    indices.push(vertexCount + 2, vertexCount + 1, vertexCount + 3);
    vertexCount += 2;
    vertexCount += 2;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

// --- Generate Carpet Grass Instances with Chunks and Curved Blades ---
function generateCarpetGrassInstances(clumpCenters, bladesPerClump = 60, clumpRadius = 0.22, layer, params, width, height, getZ, numBladeShapes) {
  const instances = [];
  clumpCenters.forEach(pt => {
    const centerX = (pt.x / (width - 1) - 0.5) * params.width;
    const centerY = (pt.y / (height - 1) - 0.5) * params.height;
    const idx = pt.y * width + pt.x;
    const centerZ = getZ(pt.x, pt.y);
    for (let i = 0; i < bladesPerClump; i++) {
      // Each chunk = 3 cross blades (0, 60, 120 deg)
      const chunkAngle = Math.random() * 2 * Math.PI;
      const chunkRadius = Math.random() * clumpRadius;
      const chunkX = centerX + Math.cos(chunkAngle) * chunkRadius;
      const chunkY = centerY + Math.sin(chunkAngle) * chunkRadius;
      const chunkZ = centerZ;
      const chunkScale = layer.scale * (0.8 + Math.random() * 0.6);
      for (let cut = 0; cut < 3; cut++) {
        const cutAngle = chunkAngle + (cut * Math.PI * 2) / 3 + (Math.random() - 0.5) * 0.2;
        const rotY = cutAngle;
        const scale = chunkScale * (0.9 + Math.random() * 0.2);
        // Randomly pick a blade shape index
        const bladeShapeIdx = Math.floor(Math.random() * numBladeShapes);
        instances.push({ x: chunkX, y: chunkZ, z: chunkY, rotY, scale, bladeShapeIdx });
      }
    }
  });
  return instances;
}

export default function InstancedGrassClumps({ points, getZ, width, height, layer, params }) {
  const meshRefGrass = useRef();
  const tempObj = useRef(new Object3D());
  const [bladeGeometries, setBladeGeometries] = useState([]);
  const [grassColors, setGrassColors] = useState([]);
  const [grassInstances, setGrassInstances] = useState([]);
  const numBladeShapes = 10;

  // Precompute a set of curved blade geometries
  useEffect(() => {
    const geos = [];
    for (let i = 0; i < numBladeShapes; i++) {
      const bendAmount = 0.08 + Math.random() * 0.18;
      const bendDirection = Math.random() * 2 * Math.PI;
      const height = 0.32 + Math.random() * 0.18;
      geos.push(createCurvedBladeGeometry({ bendAmount, bendDirection, height }));
    }
    setBladeGeometries(geos);
  }, []);

  // Generate carpet grass instances and per-instance colors
  useEffect(() => {
    if (!points || bladeGeometries.length === 0) return;
    const bladesPerClump = 60;
    const clumpRadius = 0.22;
    const instances = generateCarpetGrassInstances(points, bladesPerClump, clumpRadius, layer, params, width, height, getZ, numBladeShapes);
    setGrassInstances(instances);
    // Per-instance color
    const grassColorsArr = [];
    for (let i = 0; i < instances.length; i++) {
      const g = 0.5 + Math.random() * 0.3;
      const color = new Color().setRGB(0.13, g, 0.13 + Math.random() * 0.1);
      grassColorsArr.push(color);
    }
    setGrassColors(grassColorsArr);
  }, [points, layer, params, width, height, getZ, bladeGeometries]);

  useEffect(() => {
    if (bladeGeometries.length === 0) return;
    if (!meshRefGrass.current) return;
    for (let i = 0; i < grassInstances.length; i++) {
      const inst = grassInstances[i];
      tempObj.current.position.set(inst.x, inst.y, inst.z);
      tempObj.current.rotation.set(0, inst.rotY, 0);
      tempObj.current.scale.set(inst.scale, inst.scale, inst.scale);
      tempObj.current.updateMatrix();
      meshRefGrass.current.setMatrixAt(i, tempObj.current.matrix);
      meshRefGrass.current.setColorAt(i, grassColors[i]);
    }
    if (meshRefGrass.current.count > 0) meshRefGrass.current.instanceMatrix.needsUpdate = true;
    if (meshRefGrass.current.count > 0) meshRefGrass.current.instanceColor.needsUpdate = true;
  }, [bladeGeometries, grassInstances, grassColors]);

  const grassMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.1 });

  if (bladeGeometries.length === 0 || grassColors.length !== grassInstances.length) return null;

  // Merge all blade geometries into one big geometry for instancing
  // For each instance, pick the geometry segment corresponding to bladeShapeIdx
  // For performance, we use the first geometry and randomize transform, but for true per-instance geometry, use InstancedMesh per geometry (advanced)
  // Here, we use the first geometry for all, but you can extend to use multiple InstancedMeshes if desired

  return (
    <instancedMesh
      ref={meshRefGrass}
      args={[bladeGeometries[0], grassMaterial, grassInstances.length]}
      castShadow
    />
  );
} 