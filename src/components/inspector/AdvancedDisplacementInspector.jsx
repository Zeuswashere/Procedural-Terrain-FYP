import React, { useState, useEffect, useCallback } from 'react';

const AdvancedDisplacementInspector = ({ node, onChangeNodeData }) => {
  const defaultData = {
    label: 'Advanced Displacement',
    amplitude: 10,
    frequency: 1,
    lacunarity: 2.0,
    gain: 0.5,
    octaves: 4,
    ridged: false,
    waterLevel: 0,
    seed: 12345,
    useDomainWarp: false,
    warpStrength: 0.5,
    applyErosion: false,
    erosionIterations: 10,
    erosionFactor: 0.1,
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

  const [localAmplitude, setLocalAmplitude] = useState(String(data.amplitude));
  const [localFrequency, setLocalFrequency] = useState(String(data.frequency));
  const [localRidged, setLocalRidged] = useState(String(data.ridged));
  const [localWaterLevel, setLocalWaterLevel] = useState(String(data.waterLevel));
  const [localUseWarp, setLocalUseWarp] = useState(data.useDomainWarp);
  const [localWarpStrength, setLocalWarpStrength] = useState(String(data.warpStrength));
  const [localSeed, setLocalSeed] = useState(String(data.seed));
  const [localApplyErosion, setLocalApplyErosion] = useState(data.applyErosion);
  const [localErosionIterations, setLocalErosionIterations] = useState(String(data.erosionIterations));
  const [localErosionFactor, setLocalErosionFactor] = useState(String(data.erosionFactor));

  useEffect(() => {
    if (node?.data) {
      setLocalAmplitude(String(node.data.amplitude));
      setLocalFrequency(String(node.data.frequency));
      setLocalRidged(String(node.data.ridged));
      setLocalWaterLevel(String(node.data.waterLevel));
      setLocalUseWarp(node.data.useDomainWarp);
      setLocalWarpStrength(String(node.data.warpStrength));
      setLocalSeed(String(node.data.seed));
      setLocalApplyErosion(node.data.applyErosion);
      setLocalErosionIterations(String(node.data.erosionIterations));
      setLocalErosionFactor(String(node.data.erosionFactor));
    }
  }, [node]);

  const commitAmplitude = useCallback(() => {
    const value = parseFloat(localAmplitude);
    onChangeNodeData(node.id, { amplitude: isNaN(value) ? 1.0 : value });
  }, [localAmplitude, node?.id, onChangeNodeData]);

  const commitFrequency = useCallback(() => {
    const value = parseFloat(localFrequency);
    onChangeNodeData(node.id, { frequency: isNaN(value) ? 1.0 : value });
  }, [localFrequency, node?.id, onChangeNodeData]);

  const commitRidged = useCallback(() => {
    const value = localRidged === 'true' || localRidged === true;
    onChangeNodeData(node.id, { ridged: value });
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

  const commitApplyErosion = useCallback(() => {
    onChangeNodeData(node.id, { applyErosion: localApplyErosion });
  }, [localApplyErosion, node?.id, onChangeNodeData]);

  const commitErosionIterations = useCallback(() => {
    const value = parseInt(localErosionIterations, 10);
    onChangeNodeData(node.id, { erosionIterations: isNaN(value) ? 10 : value });
  }, [localErosionIterations, node?.id, onChangeNodeData]);

  const commitErosionFactor = useCallback(() => {
    const value = parseFloat(localErosionFactor);
    onChangeNodeData(node.id, { erosionFactor: isNaN(value) ? 0.1 : value });
  }, [localErosionFactor, node?.id, onChangeNodeData]);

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
        <label>Ridged Noise (true/false):</label>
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
      <div>
        <label>Apply Erosion:</label>
        <input
          type="checkbox"
          checked={localApplyErosion}
          onChange={(e) => setLocalApplyErosion(e.target.checked)}
          onBlur={commitApplyErosion}
        />
      </div>
      {localApplyErosion && (
        <>
          <div>
            <label>Erosion Iterations:</label>
            <input
              type="text"
              value={localErosionIterations}
              onChange={(e) => setLocalErosionIterations(e.target.value)}
              onBlur={commitErosionIterations}
            />
          </div>
          <div>
            <label>Erosion Factor:</label>
            <input
              type="text"
              value={localErosionFactor}
              onChange={(e) => setLocalErosionFactor(e.target.value)}
              onBlur={commitErosionFactor}
            />
          </div>
        </>
      )}
    </div>
  );
};

export default AdvancedDisplacementInspector;
