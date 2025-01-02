import React from 'react';
import { ReactFlowProvider } from 'reactflow';
import NodeEditorApp from './NodeEditorApp.jsx';

function App() {
  return (
    <ReactFlowProvider>
      <NodeEditorApp />
    </ReactFlowProvider>
  );
}

export default App;
