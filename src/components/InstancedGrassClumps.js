import React, { useEffect, useRef, useState } from 'react';
import { Object3D } from 'three';
import { useFrame } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';

function createWindMaterial(baseMaterial) {
  const material = baseMaterial.clone();
  material.onBeforeCompile = (shader) => {
    shader.uniforms.time = { value: 0 };
    shader.vertexShader = `
      uniform float time;
      ${shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float sway = sin(position.x * 2.0 + time * 2.0 + position.z * 1.5) * 0.08 * (position.y / 1.0);
        transformed.x += sway;
        `
      )}
    `;
    material.userData.shader = shader;
  };
  return material;
}

// Deterministic hash function for assignment
function hash(i, seed) {
  let h = i ^ seed;
  h = (h ^ (h >> 13)) * 0x5bd1e995;
  h = (h ^ (h >> 15));
  return (h >>> 0) / 4294967295;
}

export default function InstancedGrassClumps({ points, getZ, width, height, layer, params }) {
  const meshRefGrass = useRef();
  const meshRefBush = useRef();
  const tempObj = useRef(new Object3D());
  const [gltfGrass, setGltfGrass] = useState();
  const [gltfBush, setGltfBush] = useState();
  const [materialGrass, setMaterialGrass] = useState();
  const [materialBush, setMaterialBush] = useState();
  const [assignments, setAssignments] = useState([]); // 0 = grass, 1 = bush

  // Load grass.glb
  useEffect(() => {
    const loader = new GLTFLoader();
    loader.load('/grass.glb', (loaded) => {
      let mesh = loaded.scene.children.find((c) => c.isMesh);
      if (!mesh) {
        loaded.scene.traverse((child) => {
          if (!mesh && child.isMesh) mesh = child;
        });
      }
      if (mesh) {
        setGltfGrass(mesh);
        setMaterialGrass(createWindMaterial(mesh.material));
      }
    });
  }, []);

  // Load bush.glb
  useEffect(() => {
    const loader = new GLTFLoader();
    loader.load('/bush.glb', (loaded) => {
      let mesh = loaded.scene.children.find((c) => c.isMesh);
      if (!mesh) {
        loaded.scene.traverse((child) => {
          if (!mesh && child.isMesh) mesh = child;
        });
      }
      if (mesh) {
        setGltfBush(mesh);
        setMaterialBush(createWindMaterial(mesh.material));
      }
    });
  }, []);

  // Assign each point to grass or bush (80% grass, 20% bush) deterministically
  useEffect(() => {
    if (!points) return;
    const arr = points.map((_, i) => (hash(i, layer.seed) < 0.2 ? 1 : 0));
    setAssignments(arr);
  }, [points, layer.seed]);

  // Update instance matrices for grass and bush
  useEffect(() => {
    if (!gltfGrass || !gltfBush) return;
    if (!meshRefGrass.current || !meshRefBush.current) return;
    let grassIdx = 0;
    let bushIdx = 0;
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
      if (assignments[i] === 1) {
        meshRefBush.current.setMatrixAt(bushIdx++, tempObj.current.matrix);
      } else {
        meshRefGrass.current.setMatrixAt(grassIdx++, tempObj.current.matrix);
      }
    });
    if (meshRefGrass.current.count > 0) meshRefGrass.current.instanceMatrix.needsUpdate = true;
    if (meshRefBush.current.count > 0) meshRefBush.current.instanceMatrix.needsUpdate = true;
  }, [points, width, height, params, layer, gltfGrass, gltfBush, getZ, assignments]);

  useFrame((state) => {
    if (materialGrass && materialGrass.userData.shader) {
      materialGrass.userData.shader.uniforms.time.value = state.clock.getElapsedTime();
    }
    if (materialBush && materialBush.userData.shader) {
      materialBush.userData.shader.uniforms.time.value = state.clock.getElapsedTime();
    }
  });

  if (!gltfGrass || !gltfBush || !materialGrass || !materialBush || assignments.length !== points.length) return null;

  // Count grass and bush instances
  const grassCount = assignments.filter(a => a === 0).length;
  const bushCount = assignments.filter(a => a === 1).length;

  return (
    <>
      {grassCount > 0 && (
        <instancedMesh
          ref={meshRefGrass}
          args={[gltfGrass.geometry, materialGrass, grassCount]}
          castShadow
        />
      )}
      {bushCount > 0 && (
        <instancedMesh
          ref={meshRefBush}
          args={[gltfBush.geometry, materialBush, bushCount]}
          castShadow
        />
      )}
    </>
  );
} 