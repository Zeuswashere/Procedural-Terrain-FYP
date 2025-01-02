import React from 'react';
import { Handle, Position } from 'reactflow';

export default function PlaneNode({ data }) {
  return (
    <div style={{ padding: 10, background: '#333', borderRadius: 5, minWidth: 120, color: '#fff' }}>
      <strong>{data.label}</strong>
      <Handle
        type="source"
        position={Position.Right}
        id="geometryOut"
        style={{ background: '#2ecc71', width: 12, height: 12, borderRadius: 6, top: '50%' }}
      />
    </div>
  );
}


