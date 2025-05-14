import React from 'react';
import { useFrame } from '@react-three/fiber';

/**
 * Simple procedural tree: brown cylinder trunk + green sphere foliage
 * @param {object} props
 * @param {Array} props.position - [x, y, z] position
 * @param {Array} props.rotation - [x, y, z] rotation (optional)
 * @param {Array} props.scale - [x, y, z] scale (optional)
 */
const Tree = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = [0.2, 0.2, 0.2] }) => {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* Trunk */}
      <mesh castShadow position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.1, 0.15, 1, 8]} />
        <meshStandardMaterial color="#8B5A2B" />
      </mesh>
      {/* Foliage */}
      <mesh castShadow position={[0, 1.2, 0]}>
        <sphereGeometry args={[0.4, 12, 12]} />
        <meshStandardMaterial color="#228B22" />
      </mesh>
    </group>
  );
};

export default Tree; 