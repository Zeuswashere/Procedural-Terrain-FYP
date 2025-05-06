import React, { useMemo } from 'react';
import * as THREE from 'three';

function RockScatter({ terrainGeometry, params }) {
  // Ensure rockPlacement has default values if not provided
  const rockPlacement = {
    densityVariation: 0.5,
    yOffset: 0.0,
    smoothness: 0.3,
    valleyDensity: 1.5,
    plainDensity: 0.3,
    ...params.rockPlacement
  };

  const rocks = useMemo(() => {
    if (!terrainGeometry || !params.enableRocks) return []; // Early return if no geometry or rocks disabled
    
    // Initialize dimensions first
    const width = params.widthSegments + 1;
    const height = params.heightSegments + 1;
    const positions = terrainGeometry.attributes.position.array;
    const baseRockCount = Math.floor((params.width * params.height * params.maxRocksPerSquareMeter) / 100);

    // Calculate terrain characteristics
    const terrainData = new Array(height);
    for (let y = 0; y < height; y++) {
      terrainData[y] = new Array(width);
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 3;
        terrainData[y][x] = { 
          height: positions[idx + 2],
          slope: 0,
          type: 1
        };
      }
    }

    // Calculate slope and terrain type
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const dx = (terrainData[y][x+1].height - terrainData[y][x-1].height) / 2;
        const dy = (terrainData[y+1][x].height - terrainData[y-1][x].height) / 2;
        terrainData[y][x].slope = Math.sqrt(dx*dx + dy*dy);
        
        // Classify terrain type
        if (terrainData[y][x].slope < 0.1) {
          terrainData[y][x].type = 0; // plain
        } else if (terrainData[y][x].height < params.waterLevel + 0.2) {
          terrainData[y][x].type = 2; // valley
        }
      }
    }

    const scatteredRocks = [];
    const placedPositions = new Set();
    const adjustedRockCount = baseRockCount * (1 + rockPlacement.densityVariation);

    for (let i = 0; i < adjustedRockCount * 3; i++) {
      const x = Math.floor(Math.random() * (width - 4)) + 2;
      const y = Math.floor(Math.random() * (height - 4)) + 2;
      
      if (placedPositions.has(`${x},${y}`)) continue;

      const idx = (y * width + x) * 3;
      const currentHeight = positions[idx + 2];
      const { type } = terrainData[y][x];

      // Skip if too far from water level
      if (Math.abs(currentHeight - params.waterLevel) > 0.3) continue;

      // Adjust probability based on terrain type
      let densityMultiplier = 1;
      switch(type) {
        case 0: densityMultiplier = rockPlacement.plainDensity; break;
        case 2: densityMultiplier = rockPlacement.valleyDensity; break;
      }

      if (Math.random() > densityMultiplier * 0.5) continue;

      // Check if mountain base (has higher neighbors)
      let higherNeighbors = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nIdx = ((y + dy) * width + (x + dx)) * 3;
          if (positions[nIdx + 2] > currentHeight * 1.1) higherNeighbors++;
        }
      }

      if (higherNeighbors >= 1) {
        placedPositions.add(`${x},${y}`);
        scatteredRocks.push({
          position: [
            positions[idx],
            positions[idx + 2] + rockPlacement.yOffset,
            -positions[idx + 1]
          ],
          rotation: [
            Math.random() * Math.PI * 2,
            Math.random() * Math.PI * 2,
            Math.random() * Math.PI * 2
          ],
          scale: [
            params.rockSize * (0.7 + Math.random() * 0.6),
            params.rockSize * (0.5 + Math.random() * 0.5),
            params.rockSize * (0.7 + Math.random() * 0.6)
          ]
        });

        if (scatteredRocks.length >= adjustedRockCount) break;
      }
    }

    return scatteredRocks;
  }, [terrainGeometry, params, rockPlacement]);

  const rockGeometry = useMemo(() => {
    // Start with octahedron (8 faces)
    const geom = new THREE.OctahedronGeometry(0.5, 
      Math.floor(rockPlacement.smoothness * 3) // More subdivisions for smoother rocks
    );
    
    // Apply controlled distortion
    const pos = geom.attributes.position;
    const originalPositions = pos.array.slice();
    const distortion = 0.3 * (1 - rockPlacement.smoothness); // Less distortion for smoother rocks
    
    for (let i = 0; i < pos.count; i++) {
      pos.setX(i, originalPositions[i*3] * (1 + (Math.random() * distortion - distortion/2)));
      pos.setY(i, originalPositions[i*3+1] * (1 + (Math.random() * distortion - distortion/2)));
      pos.setZ(i, originalPositions[i*3+2] * (1 + (Math.random() * distortion - distortion/2)));
    }
    
    geom.computeVertexNormals();
    return geom;
  }, [rockPlacement.smoothness]);

  const rockMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      roughness: params.rockRoughness,
      metalness: params.rockMetalness,
      flatShading: true,
      color: new THREE.Color().setHSL(
        params.rockBaseHue/360,
        (params.rockMinSaturation + params.rockMaxSaturation)/200,
        0.3 + Math.random() * 0.2
      )
    });
  }, [params]);

  return (
    <group>
      {rocks.map((rock, i) => {
        const hue = params.rockBaseHue/360 + (Math.random() * params.rockColorVariation/360);
        const saturation = (params.rockMinSaturation + Math.random() * 
                          (params.rockMaxSaturation - params.rockMinSaturation))/100;
        const lightness = 0.3 + Math.random() * 0.2;
        const color = new THREE.Color().setHSL(hue, saturation, lightness);

        return (
          <mesh
            key={i}
            geometry={rockGeometry}
            material={rockMaterial.clone()}
            position={rock.position}
            rotation={rock.rotation}
            scale={rock.scale}
            castShadow
            receiveShadow
          />
        );
      })}
    </group>
  );
}

export default RockScatter; 