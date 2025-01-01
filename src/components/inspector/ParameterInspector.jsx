import React from 'react';
import PlaneInspector from './PlaneInspector.jsx';
import AdvancedDisplacementInspector from './AdvancedDisplacementInspector.jsx';
import SmoothInspector from './SmoothInspector.jsx';
import OutputInspector from './OutputInspector.jsx';

const ParameterInspector = ({ node, onChangeNodeData }) => {
  if (!node || !node.data) {
    return <div style={{ padding: 10 }}>No parameters available. Please select a valid node.</div>;
  }

  switch (node.type) {
    case 'planeNode':
      return <PlaneInspector node={node} onChangeNodeData={onChangeNodeData} />;
    case 'advancedDisplacementNode':
      return <AdvancedDisplacementInspector node={node} onChangeNodeData={onChangeNodeData} />;
    case 'smoothNode':
      return <SmoothInspector node={node} onChangeNodeData={onChangeNodeData} />;
    case 'outputNode':
      return <OutputInspector node={node} />;
    default:
      return <div style={{ padding: 10 }}>No parameters available for this node type.</div>;
  }
};

export default ParameterInspector;
