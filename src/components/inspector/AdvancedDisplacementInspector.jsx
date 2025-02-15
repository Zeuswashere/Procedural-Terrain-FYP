import React, { useState, useEffect, useCallback } from 'react';

const AdvancedDisplacementInspector = ({ node, onChangeNodeData }) => {
  // Ensure node exists to prevent early return issues
  const defaultData = {
    label: 'Advanced Displacement',
    amplitude: 10,
    frequency: 1,
    lacunarity: 2.0,
    gain: 0.5,
    octaves: 4,
    ridged: false,
    waterLevel: 0,
    seed: 12345, // Set the seed value
    onChange: (newData) => {
      // Update the node's data in the state
      setNodes((nds) =>
        nds.map((node) =>
          node.id === newNode.id ? { ...node, data: { ...node.data, ...newData } } : node
        )
      );
  },
};

  const data = node?.data || defaultData;

  // Define all states
  const [localAmplitude, setLocalAmplitude] = useState(String(data.amplitude));
  const [localFrequency, setLocalFrequency] = useState(String(data.frequency));
  const [localRidged, setLocalRidged] = useState(String(data.ridgedFactor));
  const [localWaterLevel, setLocalWaterLevel] = useState(String(data.waterLevel));
  const [localUseWarp, setLocalUseWarp] = useState(data.useDomainWarp);
  const [localWarpStrength, setLocalWarpStrength] = useState(String(data.warpStrength));
  const [localSeed, setLocalSeed] = useState(String(data.seed));

  // Synchronize states with node data
  useEffect(() => {
    if (node?.data) {
      setLocalAmplitude(String(node.data.amplitude));
      setLocalFrequency(String(node.data.frequency));
      setLocalRidged(String(node.data.ridgedFactor));
      setLocalWaterLevel(String(node.data.waterLevel));
      setLocalUseWarp(node.data.useDomainWarp);
      setLocalWarpStrength(String(node.data.warpStrength));
      setLocalSeed(String(node.data.seed));
    }
  }, [node]);

  // Define callbacks to commit changes
  const commitAmplitude = useCallback(() => {
    const value = parseFloat(localAmplitude);
    onChangeNodeData(node.id, { amplitude: isNaN(value) ? 1.0 : value });
  }, [localAmplitude, node?.id, onChangeNodeData]);

  const commitFrequency = useCallback(() => {
    const value = parseFloat(localFrequency);
    onChangeNodeData(node.id, { frequency: isNaN(value) ? 1.0 : value });
  }, [localFrequency, node?.id, onChangeNodeData]);

  const commitRidged = useCallback(() => {
    const value = parseFloat(localRidged);
    onChangeNodeData(node.id, { ridgedFactor: isNaN(value) ? 0.0 : value });
  }, [localRidged, node?.id, onChangeNodeData]);

  const commitWaterLevel = useCallback(() => {
    const value = parseFloat(localWaterLevel);
    onChangeNodeData(node.id, { waterLevel: isNaN(value) ? 0.0 : value });
  }, [localWaterLevel, node?.id, onChangeNodeData]);

  const commitUseWarp = useCallback(() => {
    onChangeNodeData(node.id, { useDomainWarp: localUseWarp });
  }, [localUseWarp, node?.id, onChangeNodeData]);

  const commitWarpStrength = useCallback(() => {
    const value = parseFloat(localWarpStrength);
    onChangeNodeData(node.id, { warpStrength: isNaN(value) ? 0.5 : value });
  }, [localWarpStrength, node?.id, onChangeNodeData]);

  const commitSeed = useCallback(() => {
    const value = parseInt(localSeed, 10);
    onChangeNodeData(node.id, { seed: isNaN(value) ? 12345 : value });
  }, [localSeed, node?.id, onChangeNodeData]);

  // Render UI
  if (!node) {
    return <div>No node selected</div>;
  }

  return (
    <div style={{ padding: '10px' }}>
      <h3>{data.label}</h3>
      <div>
        <label>Amplitude:</label>
        <input
          type="text"
          value={localAmplitude}
          onChange={(e) => setLocalAmplitude(e.target.value)}
          onBlur={commitAmplitude}
        />
      </div>
      <div>
        <label>Frequency:</label>
        <input
          type="text"
          value={localFrequency}
          onChange={(e) => setLocalFrequency(e.target.value)}
          onBlur={commitFrequency}
        />
      </div>
      <div>
        <label>Ridged Factor:</label>
        <input
          type="text"
          value={localRidged}
          onChange={(e) => setLocalRidged(e.target.value)}
          onBlur={commitRidged}
        />
      </div>
      <div>
        <label>Water Level:</label>
        <input
          type="text"
          value={localWaterLevel}
          onChange={(e) => setLocalWaterLevel(e.target.value)}
          onBlur={commitWaterLevel}
        />
      </div>
      <div>
        <label>Use Domain Warp:</label>
        <input
          type="checkbox"
          checked={localUseWarp}
          onChange={(e) => setLocalUseWarp(e.target.checked)}
          onBlur={commitUseWarp}
        />
      </div>
      {localUseWarp && (
        <div>
          <label>Warp Strength:</label>
          <input
            type="text"
            value={localWarpStrength}
            onChange={(e) => setLocalWarpStrength(e.target.value)}
            onBlur={commitWarpStrength}
          />
        </div>
      )}
      <div>
        <label>Seed:</label>
        <input
          type="text"
          value={localSeed}
          onChange={(e) => setLocalSeed(e.target.value)}
          onBlur={commitSeed}
        />
      </div>
    </div>
  );
};

export default AdvancedDisplacementInspector;
