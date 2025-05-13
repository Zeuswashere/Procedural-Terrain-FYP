import React from 'react';
import PropTypes from 'prop-types';

const presets = {
  mountains: {
    name: "Mountains & Valleys",
    params: {
      amplitude: 2.5,
      frequency: 0.15,
      octaves: 8,
      lacunarity: 2.1,
      gain: 0.45,
      ridged: true,
      ridgedOffset: 0.7,
      useDomainWarp: true,
      warpType: 'fractal',
      warpStrength: 0.25,
      warpFrequency: 0.2,
      warpIterations: 2,
      erosionFactor: 0.04,
      erosionRadius: 4,
      smoothFactor: 0.35
    }
  },
  plains: {
    name: "Rolling Plains",
    params: {
      amplitude: 0.3,
      frequency: 0.2,
      octaves: 4,
      lacunarity: 2.0,
      gain: 0.5,
      ridged: false,
      ridgedOffset: 0,
      useDomainWarp: false,
      warpType: 'simplex',
      warpStrength: 0,
      warpFrequency: 0,
      warpIterations: 0,
      erosionFactor: 0.02,
      erosionRadius: 5,
      smoothFactor: 0.7
    }
  },
  forest: {
    name: "Forest Hills",
    params: {
      amplitude: 0.8,
      frequency: 0.25,
      octaves: 5,
      lacunarity: 2.0,
      gain: 0.5,
      ridged: false,
      ridgedOffset: 0,
      useDomainWarp: true,
      warpType: 'simplex',
      warpStrength: 0.3,
      warpFrequency: 0.2,
      warpIterations: 1,
      erosionFactor: 0.03,
      erosionRadius: 4,
      smoothFactor: 0.4
    }
  }
};

const PresetPanel = ({ onSelectPreset }) => {
  return (
    <div style={{
      position: 'absolute',
      top: '20px',
      right: '20px',
      backgroundColor: 'rgba(42, 42, 42, 0.9)',
      padding: '15px',
      borderRadius: '8px',
      boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)',
      zIndex: 1000
    }}>
      <h3 style={{ 
        color: '#9cdcfe', 
        margin: '0 0 15px 0',
        fontSize: '16px',
        borderBottom: '1px solid #444'
      }}>
        Terrain Presets
      </h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {Object.entries(presets).map(([key, preset]) => (
          <button
            key={key}
            onClick={() => onSelectPreset(preset.params)}
            style={{
              padding: '8px 12px',
              backgroundColor: '#3c3c3c',
              border: '1px solid #666',
              borderRadius: '4px',
              color: '#fff',
              cursor: 'pointer',
              fontSize: '14px',
              transition: 'all 0.2s ease',
              ':hover': {
                backgroundColor: '#4c4c4c',
                borderColor: '#888'
              }
            }}
          >
            {preset.name}
          </button>
        ))}
      </div>
    </div>
  );
};

PresetPanel.propTypes = {
  onSelectPreset: PropTypes.func.isRequired
};

export default PresetPanel; 