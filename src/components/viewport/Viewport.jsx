import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { computeFinalGeometry } from '../utils/geometryUtils.js';

export default function Viewport({ nodes, edges }) {
  const finalGeometry = useMemo(() => computeFinalGeometry(nodes, edges), [nodes, edges]);

  return (
    <div style={{ width: '100%', height: '100%', background: '#202020' }}>
      <Canvas shadowMap camera={{ position: [5, 5, 5], fov: 50 }}>
        <ambientLight intensity={0.3} />
        <directionalLight position={[10, 10, 5]} intensity={0.8} castShadow />
        {finalGeometry && (
          <mesh
            geometry={finalGeometry}
            rotation={[-Math.PI / 2, 0, 0]}
            receiveShadow
            castShadow
          >
            <meshStandardMaterial
              vertexColors={true}
              side={THREE.DoubleSide}
              metalness={0}
              roughness={0.7}
            />
          </mesh>
        )}
        <OrbitControls enableZoom enableRotate enablePan />
      </Canvas>
    </div>
  );
}
