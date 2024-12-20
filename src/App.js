import React, { useState, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { MOUSE } from 'three';
import { FaCube, FaArrowUp, FaArrowDown, FaArrowsAlt, FaThLarge } from 'react-icons/fa';
import { createNoise2D } from 'simplex-noise';

function DisplacedPlane({ width, height, widthSegments, heightSegments, noiseConfig }) {
  const meshRef = useRef();

  const geometryArgs = [width, height, widthSegments, heightSegments];

  const positions = useMemo(() => {
    // Create a temporary plane geometry to retrieve initial vertex positions
    const tempGeo = new THREE.PlaneGeometry(...geometryArgs);
    const positionAttr = tempGeo.getAttribute('position');
    
    // Create a 2D noise function
    // Using Math.random for simplicity. For a deterministic seed, integrate a seeded RNG.
    const noise2D = createNoise2D(Math.random);

    for (let i = 0; i < positionAttr.count; i++) {
      const x = positionAttr.getX(i);
      const y = positionAttr.getY(i);

      // Apply noise-based displacement
      const noiseValue = noise2D(x * noiseConfig.frequency, y * noiseConfig.frequency) * noiseConfig.amplitude;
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
    <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]}>
      {/* widthSegments and heightSegments specify the subdivisions */}
      <planeGeometry args={geometryArgs} />
      <meshStandardMaterial color="lightgray" />
    </mesh>
  );
}

function App() {
  const [showDisplacementMenu, setShowDisplacementMenu] = useState(false);
  const [showSubdivisionMenu, setShowSubdivisionMenu] = useState(false);

  const [planePosition, setPlanePosition] = useState([0, 0, 0]);
  const [widthSegments, setWidthSegments] = useState(10);
  const [heightSegments, setHeightSegments] = useState(10);

  const [noiseConfig, setNoiseConfig] = useState({
    seed: 'seed',
    amplitude: 0.5,
    frequency: 1.0,
  });

  const toggleDisplacementMenu = () => {
    setShowDisplacementMenu(!showDisplacementMenu);
  };

  const toggleSubdivisionMenu = () => {
    setShowSubdivisionMenu(!showSubdivisionMenu);
  };

  const updateDisplacement = (axis, value) => {
    const newPos = [...planePosition];
    const parsedValue = parseFloat(value) || 0;
    if (axis === 'x') newPos[0] = parsedValue;
    if (axis === 'y') newPos[1] = parsedValue;
    if (axis === 'z') newPos[2] = parsedValue;
    setPlanePosition(newPos);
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
        {/* Icon for displacement adjustments */}
        <div style={{ marginBottom: '20px', cursor: 'pointer' }} onClick={toggleDisplacementMenu}>
          <FaArrowsAlt size={30} title="Displacement" />
        </div>
      </div>

      {/* Main 3D View Container */}
      <div style={{ flexGrow: 1, position: 'relative' }}>
        <Canvas camera={{ position: [5, 5, 5], fov: 50 }}>
          <ambientLight intensity={0.5} />
          <pointLight position={[10, 10, 10]} />

          {/* Displaced and subdivided plane */}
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

        {/* Displacement Menu (over canvas) */}
        {showDisplacementMenu && (
          <div
            style={{
              position: 'absolute',
              top: showSubdivisionMenu ? '220px' : '20px', // Adjust to avoid overlap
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
            <h4 style={{ margin: '0 0 10px' }}>Displacement</h4>
            <div style={{ marginBottom: '10px' }}>
              <label style={{ marginRight: '10px' }}>X Pos:</label>
              <input
                type="number"
                value={planePosition[0]}
                onChange={(e) => updateDisplacement('x', e.target.value)}
              />
            </div>
            <div style={{ marginBottom: '10px' }}>
              <label style={{ marginRight: '10px' }}>Y Pos:</label>
              <input
                type="number"
                value={planePosition[1]}
                onChange={(e) => updateDisplacement('y', e.target.value)}
              />
            </div>
            <div style={{ marginBottom: '10px' }}>
              <label style={{ marginRight: '10px' }}>Z Pos:</label>
              <input
                type="number"
                value={planePosition[2]}
                onChange={(e) => updateDisplacement('z', e.target.value)}
              />
            </div>
            <hr style={{ margin: '10px 0' }} />
            <h4 style={{ margin: '0 0 10px' }}>Noise Settings</h4>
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
