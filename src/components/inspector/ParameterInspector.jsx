import React from 'react';

function ParameterInspector({ node, onChangeNodeData }) {
  if (!node) {
    return <div style={{ color: 'white' }}>Select a node to edit its parameters.</div>;
  }

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    const newValue = type === 'checkbox' ? checked : (isNaN(value) ? value : parseFloat(value));

    if (onChangeNodeData) {
      onChangeNodeData(node.id, { [name]: newValue });
    }
  };

  return (
    <div style={{ color: 'white' }}>
      <h3>{node.data.label}</h3>
      {Object.entries(node.data).map(([key, value]) => (
        key !== 'label' && (
          <div key={key} style={{ marginBottom: '10px' }}>
            <label style={{ display: 'block' }}>{key}:</label>
            <input
              type={typeof value === 'boolean' ? 'checkbox' : 'number'}
              name={key}
              value={typeof value === 'boolean' ? undefined : value}
              checked={typeof value === 'boolean' ? value : undefined}
              onChange={handleChange}
              style={{ width: '100%' }}
            />
          </div>
        )
      ))}
    </div>
  );
}

export default ParameterInspector;
