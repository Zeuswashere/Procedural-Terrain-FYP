import React from 'react';

export default function NodeDrawer({ isOpen, onAddNode, onClose }) {
  if (!isOpen) return null;

  const drawerStyle = { /* styling */ };
  const buttonStyle = { /* styling */ };

  const nodeTypesAvailable = [
    { type: 'planeNode', label: 'Plane Node' },
    { type: 'advancedDisplacementNode', label: 'Advanced Displacement' },
    { type: 'smoothNode', label: 'Smooth Node' },
    { type: 'outputNode', label: 'Output Node' },
  ];

  return (
    <div style={drawerStyle}>
      <strong>Add a Node</strong>
      {nodeTypesAvailable.map((nt) => (
        <button
          key={nt.type}
          style={buttonStyle}
          onClick={() => {
            onAddNode(nt.type);
            onClose();
          }}
        >
          {nt.label}
        </button>
      ))}
    </div>
  );
}
