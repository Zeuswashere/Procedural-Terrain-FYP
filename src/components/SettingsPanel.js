import React from 'react';
import ParameterControl from './ParameterControl';

const SettingsPanel = ({ params, onParamChange, onReset }) => {
  const handleParamChange = (key, value) => {
    onParamChange(key, value);
  };

  const renderSection = (title, children) => (
    <div style={{ marginBottom: '25px' }}>
      <h3 style={{ color: '#9cdcfe', borderBottom: '1px solid #333', paddingBottom: '5px' }}>
        {title}
      </h3>
      {children}
    </div>
  );

  return (
    <div style={{ width: '400px', padding: '20px', overflowY: 'auto', borderRight: '1px solid #333', backgroundColor: '#252526' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ color: '#569cd6', margin: 0 }}>Terrain Generator</h2>
        <button 
          onClick={onReset}
          style={{
            padding: '8px 16px',
            backgroundColor: '#3c3c3c',
            color: '#fff',
            border: '1px solid #666',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '14px'
          }}
        >
          Reset to Defaults
        </button>
      </div>
      
      {renderSection('Base Terrain', (
        <>
          <ParameterControl label="Width" type="range" min="1" max="20" step="0.1" value={params.width} onChange={v => handleParamChange('width', +v)} />
          <ParameterControl label="Height" type="range" min="1" max="20" step="0.1" value={params.height} onChange={v => handleParamChange('height', +v)} />
          <ParameterControl label="Segments" type="number" min="4" max="128" value={params.widthSegments} onChange={v => {
            handleParamChange('widthSegments', +v);
            handleParamChange('heightSegments', +v);
          }} />
        </>
      ))}

      {renderSection('Noise', (
        <>
          <ParameterControl label="Amplitude" type="range" min="0" max="5" step="0.1" value={params.amplitude} onChange={v => handleParamChange('amplitude', +v)} />
          <ParameterControl label="Frequency" type="range" min="0.1" max="1" step="0.1" value={params.frequency} onChange={v => handleParamChange('frequency', +v)} />
          <ParameterControl label="Octaves" type="range" min="1" max="8" step="0.1" value={params.octaves} onChange={v => handleParamChange('octaves', +v)} />
          <ParameterControl label="Lacunarity" type="range" min="1" max="3" step="0.1" value={params.lacunarity} onChange={v => handleParamChange('lacunarity', +v)} />
          <ParameterControl label="Gain" type="range" min="0" max="1" step="0.1" value={params.gain} onChange={v => handleParamChange('gain', +v)} />
          <ParameterControl label="Seed" type="number" value={params.seed} onChange={v => handleParamChange('seed', +v)} />
          <ParameterControl label="Ridged Noise" type="checkbox" value={params.ridged} onChange={v => handleParamChange('ridged', v)} />
          {params.ridged && (
            <ParameterControl label="Ridged Offset" type="range" min="0" max="2" step="0.1" value={params.ridgedOffset} onChange={v => handleParamChange('ridgedOffset', +v)} />
          )}
          <ParameterControl label="Water Level" type="range" min="-2" max="2" step="0.1" value={params.waterLevel} onChange={v => handleParamChange('waterLevel', +v)} />
        </>
      ))}

      {renderSection('Domain Warp', (
        <>
          <ParameterControl label="Use Domain Warp" type="checkbox" value={params.useDomainWarp} onChange={v => handleParamChange('useDomainWarp', v)} />
          {params.useDomainWarp && (
            <>
              <ParameterControl label="Warp Type" type="select" options={[
                { value: 'simplex', label: 'Simple' },
                { value: 'fractal', label: 'Fractal' }
              ]} value={params.warpType} onChange={v => handleParamChange('warpType', v)} />
              <ParameterControl label="Warp Strength" type="range" min="0" max="2" step="0.1" value={params.warpStrength} onChange={v => handleParamChange('warpStrength', +v)} />
              <ParameterControl label="Warp Frequency" type="range" min="0.1" max="3" step="0.1" value={params.warpFrequency} onChange={v => handleParamChange('warpFrequency', +v)} />
              {params.warpType === 'fractal' && (
                <ParameterControl label="Warp Iterations" type="number" min="1" max="5" value={params.warpIterations} onChange={v => handleParamChange('warpIterations', +v)} />
              )}
            </>
          )}
        </>
      ))}

      {renderSection('Erosion', (
        <>
          <ParameterControl label="Apply Erosion" type="checkbox" value={params.applyErosion} onChange={v => handleParamChange('applyErosion', v)} />
          {params.applyErosion && (
            <>
              <ParameterControl label="Erosion Type" type="select" options={[
                { value: 'hydraulic', label: 'Hydraulic' },
                { value: 'thermal', label: 'Thermal' },
                { value: 'tectonic', label: 'Tectonic' }
              ]} value={params.erosionType} onChange={v => handleParamChange('erosionType', v)} />
              <ParameterControl label="Iterations" type="number" min="1" max="500" value={params.erosionIterations} onChange={v => handleParamChange('erosionIterations', +v)} />
              <ParameterControl label="Factor" type="range" min="0" max="0.5" step="0.01" value={params.erosionFactor} onChange={v => handleParamChange('erosionFactor', +v)} />
              <ParameterControl label="Radius" type="number" min="1" max="5" value={params.erosionRadius} onChange={v => handleParamChange('erosionRadius', +v)} />
            </>
          )}
        </>
      ))}

      {renderSection('Smoothing', (
        <>
          <ParameterControl label="Apply Smoothing" type="checkbox" value={params.applySmoothing} onChange={v => handleParamChange('applySmoothing', v)} />
          {params.applySmoothing && (
            <>
              <ParameterControl label="Iterations" type="number" min="1" max="10" value={params.smoothIterations} onChange={v => handleParamChange('smoothIterations', +v)} />
              <ParameterControl label="Factor" type="range" min="0" max="1" step="0.1" value={params.smoothFactor} onChange={v => handleParamChange('smoothFactor', +v)} />
            </>
          )}
        </>
      ))}

      {renderSection('Lighting & Material', (
        <>
          <ParameterControl label="Sun Intensity" type="range" min="0" max="2" step="0.1" value={params.sunIntensity} onChange={v => handleParamChange('sunIntensity', +v)} />
          <ParameterControl label="Sun Elevation" type="range" min="0" max="90" step="1" value={params.sunElevation} onChange={v => handleParamChange('sunElevation', +v)} />
          <ParameterControl label="Sun Azimuth" type="range" min="0" max="360" step="1" value={params.sunAzimuth} onChange={v => handleParamChange('sunAzimuth', +v)} />
          <ParameterControl label="Color" type="color" value={params.materialColor} onChange={v => handleParamChange('materialColor', v)} />
          <ParameterControl label="Wireframe" type="checkbox" value={params.wireframe} onChange={v => handleParamChange('wireframe', v)} />
          <ParameterControl label="Flat Shading" type="checkbox" value={params.flatShading} onChange={v => handleParamChange('flatShading', v)} />
        </>
      ))}
    </div>
  );
};

export default SettingsPanel; 