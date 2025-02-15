import React from 'react';
import { Handle, Position } from 'reactflow';

export default function AdvancedDisplacementNode({ data }) {
  return (
    <div style={{ padding: 10, background: '#626262', borderRadius: 5, minWidth: 200, color: '#fff' }}>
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
        <label>Ridged Noise: </label>
        <input
          type="checkbox"
          checked={data.ridged}
          onChange={(e) => data.onChange({ ...data, ridged: e.target.checked })}
        />
      </div>
      <div>
        <label>Seed: {data.seed}</label>
        <input
          type="number"
          value={data.seed}
          onChange={(e) => data.onChange({ ...data, seed: parseInt(e.target.value) })}
        />
      </div>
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