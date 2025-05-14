import React from 'react';

// Simple seeded RNG
function mulberry32(a) {
  return function() {
    var t = a += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
}

/**
 * Procedural tree: trunk, branches, and clumpy foliage
 * @param {object} props
 * @param {Array} props.position - [x, y, z] position
 * @param {Array} props.rotation - [x, y, z] rotation (optional)
 * @param {Array} props.scale - [x, y, z] scale (optional)
 * @param {number} props.seed - Seed for deterministic randomization
 */
const Tree = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = [0.2, 0.2, 0.2], seed = 1 }) => {
  const rng = mulberry32(seed);

  // Trunk
  const trunkHeight = 0.9 + rng() * 0.4;
  const trunkRadius = 0.08 + rng() * 0.05;
  const trunkBend = (rng() - 0.5) * 0.2; // slight bend

  // Branches
  const branchCount = 2 + Math.floor(rng() * 3); // 2-4
  const branches = Array.from({ length: branchCount }).map((_, i) => {
    const angle = rng() * Math.PI * 2;
    const height = trunkHeight * (0.5 + rng() * 0.4);
    const length = 0.3 + rng() * 0.2;
    const branchRadius = trunkRadius * 0.5 * (0.7 + rng() * 0.6);
    const tilt = 0.5 + rng() * 0.7; // upward tilt
    return {
      key: `branch-${i}`,
      position: [Math.cos(angle) * 0.1, height, Math.sin(angle) * 0.1],
      rotation: [tilt, angle, 0],
      length,
      branchRadius
    };
  });

  // Foliage
  const foliageCount = 2 + Math.floor(rng() * 3); // 2-4
  const foliage = Array.from({ length: foliageCount }).map((_, i) => {
    const angle = rng() * Math.PI * 2;
    const height = trunkHeight * (0.7 + rng() * 0.3) + rng() * 0.2;
    const offset = 0.15 + rng() * 0.12;
    const size = 0.32 + rng() * 0.18;
    return {
      key: `foliage-${i}`,
      position: [Math.cos(angle) * offset, height, Math.sin(angle) * offset],
      size,
      color: `hsl(${90 + rng() * 40}, 60%, ${35 + rng() * 25}%)`
    };
  });

  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* Trunk */}
      <mesh castShadow position={[0, trunkHeight / 2, 0]} rotation={[trunkBend, 0, 0]}>
        <cylinderGeometry args={[trunkRadius * 0.7, trunkRadius, trunkHeight, 8]} />
        <meshStandardMaterial color="#8B5A2B" />
      </mesh>
      {/* Branches */}
      {branches.map(b => (
        <mesh
          key={b.key}
          castShadow
          position={b.position}
          rotation={b.rotation}
        >
          <cylinderGeometry args={[b.branchRadius * 0.7, b.branchRadius, b.length, 6]} />
          <meshStandardMaterial color="#7a4a1a" />
        </mesh>
      ))}
      {/* Foliage */}
      {foliage.map(f => (
        <mesh
          key={f.key}
          castShadow
          position={f.position}
        >
          <icosahedronGeometry args={[f.size, 1]} />
          <meshStandardMaterial color={f.color} />
        </mesh>
      ))}
    </group>
  );
};

export default Tree; 