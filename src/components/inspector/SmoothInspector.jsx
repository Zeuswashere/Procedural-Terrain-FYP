import React from 'react';

export default function SmoothInspector({ node, onChangeNodeData }) {
  const { label, smoothFactor } = node.data;

  const handleChange = (value) => {
    onChangeNodeData(node.id, { smoothFactor: parseFloat(value) });
  };

  return (
    <div style={{ padding: 10 }}>
      <h3>{label}</h3>
      <div>
        <label>Smooth Factor (0 to 1):</label>
        <input
          type="number"
          step="0.1"
          min="0"
          max="1"
          value={smoothFactor}
          onChange={(e) => handleChange(e.target.value)}
        />
      </div>
    </div>
  );
}

