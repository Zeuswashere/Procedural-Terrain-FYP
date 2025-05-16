import React, { useEffect, useRef, useState } from 'react';
import { Object3D, BufferGeometry, Float32BufferAttribute, Color, MeshStandardMaterial } from 'three';
import { useFrame } from '@react-three/fiber';

// --- Procedural Grass Clump Generation ---
function createGrassClumpGeometry({ bladeCount = 5, baseWidth = 0.03, tipWidth = 0.005, minHeight = 0.25, maxHeight = 0.5, minBend = -0.15, maxBend = 0.15 }) {
  const positions = [];
  const normals = [];
  const indices = [];
  let vertexCount = 0;

  for (let i = 0; i < bladeCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const height = minHeight + Math.random() * (maxHeight - minHeight);
    const bend = minBend + Math.random() * (maxBend - minBend);
    const baseX = Math.cos(angle) * 0.02;
    const baseZ = Math.sin(angle) * 0.02;
    // Four vertices: base left, base right, tip left, tip right
    const blade = [
      [baseX - baseWidth / 2, 0, baseZ],
      [baseX + baseWidth / 2, 0, baseZ],
      [baseX - tipWidth / 2 + bend, height, baseZ + bend],
      [baseX + tipWidth / 2 + bend, height, baseZ + bend],
    ];
    // Two triangles per blade
    positions.push(...blade[0], ...blade[1], ...blade[2]);
    positions.push(...blade[2], ...blade[1], ...blade[3]);
    for (let j = 0; j < 6; j++) normals.push(0, 1, 0);
    indices.push(vertexCount, vertexCount + 1, vertexCount + 2);
    indices.push(vertexCount + 3, vertexCount + 4, vertexCount + 5);
    vertexCount += 6;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

export default function InstancedGrassClumps({ points, getZ, width, height, layer, params }) {
  const meshRefGrass = useRef();
  const tempObj = useRef(new Object3D());
  const [grassGeometry, setGrassGeometry] = useState();
  const [grassColors, setGrassColors] = useState([]);

  useEffect(() => {
    setGrassGeometry(createGrassClumpGeometry({ bladeCount: 5 + Math.floor(Math.random() * 3) }));
    const grassColorsArr = [];
    points.forEach((_, i) => {
      const g = 0.5 + Math.random() * 0.3;
      const color = new Color().setRGB(0.13, g, 0.13 + Math.random() * 0.1);
      grassColorsArr.push(color);
    });
    setGrassColors(grassColorsArr);
  }, [points]);

  useEffect(() => {
    if (!grassGeometry) return;
    if (!meshRefGrass.current) return;
    let grassIdx = 0;
    points.forEach((pt, i) => {
      const rand = ((i * 9301 + layer.seed * 49297) % 233280) / 233280;
      const rand2 = ((i * 12345 + layer.seed * 67891) % 233280) / 233280;
      const jitterX = (rand - 0.5) * (1 / (width - 1)) * params.width * layer.jitter;
      const jitterY = (rand2 - 0.5) * (1 / (height - 1)) * params.height * layer.jitter;
      const x = (pt.x / (width - 1) - 0.5) * params.width + jitterX;
      const y = (pt.y / (height - 1) - 0.5) * params.height + jitterY;
      const z = getZ(pt.x, pt.y);
      const rotY = rand * Math.PI * 2;
      const scale = layer.scale * (0.8 + rand * 0.6);
      tempObj.current.position.set(x, z, y);
      tempObj.current.rotation.set(0, rotY, 0);
      tempObj.current.scale.set(scale, scale, scale);
      tempObj.current.updateMatrix();
      meshRefGrass.current.setMatrixAt(grassIdx, tempObj.current.matrix);
      meshRefGrass.current.setColorAt(grassIdx, grassColors[i]);
      grassIdx++;
    });
    if (meshRefGrass.current.count > 0) meshRefGrass.current.instanceMatrix.needsUpdate = true;
    if (meshRefGrass.current.count > 0) meshRefGrass.current.instanceColor.needsUpdate = true;
  }, [points, width, height, params, layer, grassGeometry, getZ, grassColors]);

  const grassMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.1 });

  if (!grassGeometry || grassColors.length !== points.length) return null;

  return (
    <instancedMesh
      ref={meshRefGrass}
      args={[grassGeometry, grassMaterial, points.length]}
      castShadow
    />
  );
} 