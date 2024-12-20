import React, { useState, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { MOUSE } from 'three';
import { FaCube, FaArrowUp, FaArrowDown, FaArrowsAlt, FaThLarge } from 'react-icons/fa';
import { createNoise2D } from 'simplex-noise';
import { makeNoise2D as openSimplex2D } from 'open-simplex-noise';
import { Noise } from 'noisejs'; // Perlin from noisejs

function DisplacedPlane({ width, height, widthSegments, heightSegments, noiseConfig }) {
  const meshRef = useRef();
  
  const geometryArgs = [width, height, widthSegments, heightSegments];
  
  const positions = useMemo(() => {
    const tempGeo = new THREE.PlaneGeometry(...geometryArgs);
    const positionAttr = tempGeo.getAttribute('position');
    
    const { amplitude, frequency, noiseType } = noiseConfig;

    // Setup noise generators:
    const simplex2D = createNoise2D(Math.random);
    const openSimplex = openSimplex2D(Date.now());
    const noise = new Noise(Math.random()); // Perlin noisejs instance

    // For each vertex, use its actual coordinate:
    for (let i = 0; i < positionAttr.count; i++) {
      const xCoord = positionAttr.getX(i); // world-space x
      const yCoord = positionAttr.getY(i); // world-space y

      let noiseValue = 0;
      if (noiseType === 'simplex') {
        noiseValue = simplex2D(xCoord * frequency, yCoord * frequency) * amplitude;
      } else if (noiseType === 'perlin') {
        // noisejs perlin2 returns values in [-1,1]
        noiseValue = noise.perlin2(xCoord * frequency, yCoord * frequency) * amplitude;
      } else if (noiseType === 'openSimplex') {
        noiseValue = openSimplex(xCoord * frequency, yCoord * frequency) * amplitude;
      }

      positionAttr.setZ(i, noiseValue);
    }

    positionAttr.needsUpdate = true;
    const updatedPositions = Float32Array.from(positionAttr.array);
    tempGeo.dispose();
    return updatedPositions;
  }, [geometryArgs, noiseConfig]);

  useEffect(() => {
    if (meshRef.current) {
      const geometry = meshRef.current.geometry;
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.computeVertexNormals();
    }
  }, [positions]);

  return (
    <mesh
      ref={meshRef}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
      castShadow
    >
      <planeGeometry args={geometryArgs} />
      <meshStandardMaterial color="#ccc" side={THREE.DoubleSide} metalness={0} roughness={0.5} />
    </mesh>
  );
}

function App() {
  const [showDisplacementMenu, setShowDisplacementMenu] = useState(false);
  const [showSubdivisionMenu, setShowSubdivisionMenu] = useState(false);

  const [widthSegments, setWidthSegments] = useState(10);
  const [heightSegments, setHeightSegments] = useState(10);

  const [noiseConfig, setNoiseConfig] = useState({
    seed: 'seed',
    amplitude: 0.5,
    frequency: 1.0,
    noiseType: 'simplex'
  });

  const toggleDisplacementMenu = () => {
    setShowDisplacementMenu(!showDisplacementMenu);
  };

  const toggleSubdivisionMenu = () => {
    setShowSubdivisionMenu(!showSubdivisionMenu);
  };

  const updateNoiseConfig = (key, value) => {
    const newConfig = { ...noiseConfig };
    if (key === 'amplitude' || key === 'frequency') {
      newConfig[key] = parseFloat(value) || 0;
    } else {
      newConfig[key] = value;
    }
    setNoiseConfig(newConfig);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'row', height: '100vh', width: '100vw' }}>
      {/* Left Sidebar */}
      <div
        style={{
          width: '80px',
          backgroundColor: '#333',
          color: '#fff',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '10px'
        }}
      >
        <div style={{ marginBottom: '20px', cursor: 'pointer' }}>
          <FaCube size={30} title="Add Cube" />
        </div>
        <div style={{ marginBottom: '20px', cursor: 'pointer' }}>
          <FaArrowUp size={30} title="Move Up" />
        </div>
        <div style={{ marginBottom: '20px', cursor: 'pointer' }}>
          <FaArrowDown size={30} title="Move Down" />
        </div>
        {/* Icon for subdivision adjustments */}
        <div style={{ marginBottom: '20px', cursor: 'pointer' }} onClick={toggleSubdivisionMenu}>
          <FaThLarge size={30} title="Subdivision" />
        </div>
        {/* Icon for noise adjustments */}
        <div style={{ marginBottom: '20px', cursor: 'pointer' }} onClick={toggleDisplacementMenu}>
          <FaArrowsAlt size={30} title="Noise Settings" />
        </div>
      </div>

      {/* Main 3D View Container */}
      <div style={{ flexGrow: 1, position: 'relative' }}>
        <Canvas
          shadowMap
          camera={{ position: [5, 5, 5], fov: 50 }}
        >
          <color attach="background" args={['#202020']} />
          <ambientLight intensity={0.3} />
          <directionalLight
            position={[10, 10, 5]}
            intensity={0.8}
            castShadow
            shadow-camera-far={50}
          />

          <DisplacedPlane
            width={5}
            height={5}
            widthSegments={widthSegments}
            heightSegments={heightSegments}
            noiseConfig={noiseConfig}
          />

          <OrbitControls
            enableZoom={true}
            enableRotate={true}
            enablePan={true}
            mouseButtons={{
              LEFT: MOUSE.ROTATE,
              MIDDLE: MOUSE.PAN,
              RIGHT: MOUSE.ROTATE
            }}
          />
        </Canvas>

        {/* Subdivision Menu (over canvas) */}
        {showSubdivisionMenu && (
          <div
            style={{
              position: 'absolute',
              top: '20px',
              left: '20px',
              backgroundColor: '#444',
              color: '#fff',
              padding: '10px',
              borderRadius: '5px',
              boxShadow: '0px 0px 5px rgba(0,0,0,0.3)',
              width: '200px',
              zIndex: 10
            }}
          >
            <h4 style={{ margin: '0 0 10px' }}>Subdivision</h4>
            <div style={{ marginBottom: '10px' }}>
              <label style={{ marginRight: '10px' }}>Width Segments:</label>
              <input
                type="number"
                value={widthSegments}
                onChange={(e) => setWidthSegments(Math.max(1, parseInt(e.target.value) || 1))}
              />
            </div>
            <div style={{ marginBottom: '10px' }}>
              <label style={{ marginRight: '10px' }}>Height Segments:</label>
              <input
                type="number"
                value={heightSegments}
                onChange={(e) => setHeightSegments(Math.max(1, parseInt(e.target.value) || 1))}
              />
            </div>
          </div>
        )}

        {/* Noise Settings Menu (over canvas) */}
        {showDisplacementMenu && (
          <div
            style={{
              position: 'absolute',
              top: showSubdivisionMenu ? '220px' : '20px',
              left: '20px',
              backgroundColor: '#444',
              color: '#fff',
              padding: '10px',
              borderRadius: '5px',
              boxShadow: '0px 0px 5px rgba(0,0,0,0.3)',
              width: '200px',
              zIndex: 10
            }}
          >
            <h4 style={{ margin: '0 0 10px' }}>Noise Settings</h4>
            <div style={{ marginBottom: '10px' }}>
              <label style={{ marginRight: '10px' }}>Algorithm:</label>
              <select
                value={noiseConfig.noiseType}
                onChange={(e) => updateNoiseConfig('noiseType', e.target.value)}
              >
                <option value="simplex">Simplex</option>
                <option value="perlin">Perlin</option>
                <option value="openSimplex">OpenSimplex</option>
              </select>
            </div>
            <div style={{ marginBottom: '10px' }}>
              <label style={{ marginRight: '10px' }}>Seed:</label>
              <input
                type="text"
                value={noiseConfig.seed}
                onChange={(e) => updateNoiseConfig('seed', e.target.value)}
              />
            </div>
            <div style={{ marginBottom: '10px' }}>
              <label style={{ marginRight: '10px' }}>Amplitude:</label>
              <input
                type="number"
                step="0.1"
                value={noiseConfig.amplitude}
                onChange={(e) => updateNoiseConfig('amplitude', e.target.value)}
              />
            </div>
            <div style={{ marginBottom: '10px' }}>
              <label style={{ marginRight: '10px' }}>Frequency:</label>
              <input
                type="number"
                step="0.1"
                value={noiseConfig.frequency}
                onChange={(e) => updateNoiseConfig('frequency', e.target.value)}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
