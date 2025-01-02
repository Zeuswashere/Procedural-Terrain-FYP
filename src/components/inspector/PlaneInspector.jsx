import React from 'react';

export default function PlaneInspector({ node, onChangeNodeData }) {
  const { label, width, height, widthSegments, heightSegments } = node.data;

  const handleChange = (key, value) => {
    onChangeNodeData(node.id, { [key]: value });
  };

  return (
    <div style={{ padding: 10 }}>
      <h3>{label}</h3>
      <div>
        <label>Width:</label>
        <input
          type="number"
          value={width}
          onChange={(e) => handleChange('width', parseFloat(e.target.value))}
        />
      </div>
      <div>
        <label>Height:</label>
        <input
          type="number"
          value={height}
          onChange={(e) => handleChange('height', parseFloat(e.target.value))}
        />
      </div>
      <div>
        <label>Width Segments:</label>
        <input
          type="number"
          value={widthSegments}
          onChange={(e) => handleChange('widthSegments', parseInt(e.target.value))}
        />
      </div>
      <div>
        <label>Height Segments:</label>
        <input
          type="number"
          value={heightSegments}
          onChange={(e) => handleChange('heightSegments', parseInt(e.target.value))}
        />
      </div>
    </div>
  );
}
