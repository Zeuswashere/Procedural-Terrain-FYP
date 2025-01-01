import React from 'react';

export default function OutputInspector({ node }) {
  return (
    <div style={{ padding: 10 }}>
      <h3>{node.data.label}</h3>
      <p>No parameters to adjust.</p>
    </div>
  );
}
