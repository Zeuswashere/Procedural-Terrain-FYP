import React from 'react';
import { Handle, Position } from 'reactflow';

export default function AdvancedDisplacementNode({ data }) {
  return (
    <div style={{ padding: 10, background: '#626262', borderRadius: 5, minWidth: 220, color: '#fff' }}>
      <strong>{data.label}</strong>

      <div style={{ marginTop: 10 }}>
        <label>Amplitude: {data.amplitude}</label>
        <input
          type="range"
          min="0"
          max="100"
          value={data.amplitude}
          onChange={(e) => data.onChange({ ...data, amplitude: parseFloat(e.target.value) })}
        />
      </div>

      <div>
        <label>Frequency: {data.frequency}</label>
        <input
          type="range"
          min="0"
          max="10"
          step="0.1"
          value={data.frequency}
          onChange={(e) => data.onChange({ ...data, frequency: parseFloat(e.target.value) })}
        />
      </div>

      <div>
        <label>Lacunarity: {data.lacunarity}</label>
        <input
          type="range"
          min="1"
          max="3"
          step="0.1"
          value={data.lacunarity}
          onChange={(e) => data.onChange({ ...data, lacunarity: parseFloat(e.target.value) })}
        />
      </div>

      <div>
        <label>Gain: {data.gain}</label>
        <input
          type="range"
          min="0"
          max="1"
          step="0.1"
          value={data.gain}
          onChange={(e) => data.onChange({ ...data, gain: parseFloat(e.target.value) })}
        />
      </div>

      <div>
        <label>Octaves: {data.octaves}</label>
        <input
          type="number"
          min="1"
          max="10"
          value={data.octaves}
          onChange={(e) => data.onChange({ ...data, octaves: parseInt(e.target.value) })}
        />
      </div>

      <div>
        <label>Ridged Noise:</label>
        <input
          type="checkbox"
          checked={data.ridged}
          onChange={(e) => data.onChange({ ...data, ridged: e.target.checked })}
        />
      </div>

      <div>
        <label>Water Level: {data.waterLevel}</label>
        <input
          type="range"
          min="0"
          max="50"
          step="1"
          value={data.waterLevel}
          onChange={(e) => data.onChange({ ...data, waterLevel: parseFloat(e.target.value) })}
        />
      </div>

      <div>
        <label>Use Domain Warp:</label>
        <input
          type="checkbox"
          checked={data.useDomainWarp}
          onChange={(e) => data.onChange({ ...data, useDomainWarp: e.target.checked })}
        />
      </div>

      {data.useDomainWarp && (
        <div>
          <label>Warp Strength: {data.warpStrength}</label>
          <input
            type="range"
            min="0"
            max="5"
            step="0.1"
            value={data.warpStrength}
            onChange={(e) => data.onChange({ ...data, warpStrength: parseFloat(e.target.value) })}
          />
        </div>
      )}

      <div>
        <label>Seed: {data.seed}</label>
        <input
          type="number"
          value={data.seed}
          onChange={(e) => data.onChange({ ...data, seed: parseInt(e.target.value) })}
        />
      </div>

      <div>
  <label>Apply Erosion:</label>
  <input
    type="checkbox"
    checked={data.applyErosion}
    onChange={(e) => data.onChange({ ...data, applyErosion: e.target.checked })}
  />
</div>

{data.applyErosion && (
  <>
    <div>
      <label>Erosion Type:</label>
      <select
        value={data.erosionType}
        onChange={(e) => data.onChange({ ...data, erosionType: e.target.value })}
      >
        <option value="hydraulic">Hydraulic (Water Flow)</option>
        <option value="thermal">Thermal (Slope Collapse)</option>
        <option value="tectonic">Tectonic (Jagged Cliffs)</option>
        <option value="wind">Wind (Softened Terrain)</option>
      </select>
    </div>
    <div>
      <label>Erosion Iterations:</label>
      <input
        type="number"
        min="1"
        max="500"
        value={data.erosionIterations}
        onChange={(e) => data.onChange({ ...data, erosionIterations: parseInt(e.target.value) })}
      />
    </div>
    <div>
      <label>Erosion Factor:</label>
      <input
        type="range"
        min="0"
        max="0.1"
        step="0.001"
        value={data.erosionFactor}
        onChange={(e) => data.onChange({ ...data, erosionFactor: parseFloat(e.target.value) })}
      />
    </div>
  </>
)}


      {/* Node handles for connections */}
      <Handle
        type="target"
        position={Position.Left}
        id="geometryIn"
        style={{ background: '#2ecc71', width: 12, height: 12, borderRadius: 6, top: '50%' }}
      />
      <Handle
        type="source"
        position={Position.Right}
        id="geometryOut"
        style={{ background: '#2ecc71', width: 12, height: 12, borderRadius: 6, top: '50%' }}
      />
    </div>
  );
}
