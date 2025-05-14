import React from 'react';
import PropTypes from 'prop-types';
import ParameterControl from './ParameterControl';

// eslint-disable-next-line no-unused-vars
const SettingsPanel = ({ params, onParamChange, onReset }) => {
  const handleParamChange = (key, value) => {
    onParamChange(key, value);
  };

  const renderSection = (title, children) => (
    <div style={{ marginBottom: '20px' }}>
      <h3 style={{ marginBottom: '10px', color: '#888' }}>{title}</h3>
      {children}
    </div>
  );

  return (
    <div style={{ 
      width: '300px', 
      padding: '20px', 
      backgroundColor: '#2a2a2a',
      overflowY: 'auto',
      borderRight: '1px solid #444'
    }}>
      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ marginBottom: '20px' }}>Terrain Settings</h2>
        <button 
          onClick={onReset}
          style={{
            padding: '8px 16px',
            backgroundColor: '#444',
            color: '#fff',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          Reset to Defaults
        </button>
      </div>

      {renderSection('Geometry', (
        <>
          <ParameterControl label="Width" type="range" min="1" max="20" step="0.1" value={params.width} onChange={v => handleParamChange('width', +v)} />
          <ParameterControl label="Height" type="range" min="1" max="20" step="0.1" value={params.height} onChange={v => handleParamChange('height', +v)} />
          <ParameterControl label="Width Segments" type="range" min="32" max="256" step="32" value={params.widthSegments} onChange={v => handleParamChange('widthSegments', +v)} />
          <ParameterControl label="Height Segments" type="range" min="32" max="256" step="32" value={params.heightSegments} onChange={v => handleParamChange('heightSegments', +v)} />
        </>
      ))}

      {renderSection('Noise Parameters', (
        <>
          <ParameterControl label="Amplitude" type="range" min="0" max="5" step="0.1" value={params.amplitude} onChange={v => handleParamChange('amplitude', +v)} />
          <ParameterControl label="Frequency" type="range" min="0.01" max="1" step="0.01" value={params.frequency} onChange={v => handleParamChange('frequency', +v)} />
          <ParameterControl label="Octaves" type="range" min="1" max="12" step="1" value={params.octaves} onChange={v => handleParamChange('octaves', +v)} />
          <ParameterControl label="Lacunarity" type="range" min="1" max="4" step="0.1" value={params.lacunarity} onChange={v => handleParamChange('lacunarity', +v)} />
          <ParameterControl label="Gain" type="range" min="0" max="1" step="0.05" value={params.gain} onChange={v => handleParamChange('gain', +v)} />
        </>
      ))}

      {renderSection('Ridged Noise', (
        <>
          <ParameterControl label="Ridged" type="checkbox" value={params.ridged} onChange={v => handleParamChange('ridged', v)} />
          <ParameterControl label="Ridged Offset" type="range" min="0" max="1" step="0.1" value={params.ridgedOffset} onChange={v => handleParamChange('ridgedOffset', +v)} />
        </>
      ))}

      {renderSection('Domain Warping', (
        <>
          <ParameterControl label="Use Domain Warp" type="checkbox" value={params.useDomainWarp} onChange={v => handleParamChange('useDomainWarp', v)} />
          <ParameterControl label="Warp Type" type="select" value={params.warpType} onChange={v => handleParamChange('warpType', v)} options={[
            { value: 'fractal', label: 'Fractal' },
            { value: 'simplex', label: 'Simplex' }
          ]} />
          <ParameterControl label="Warp Strength" type="range" min="0" max="1" step="0.05" value={params.warpStrength} onChange={v => handleParamChange('warpStrength', +v)} />
          <ParameterControl label="Warp Frequency" type="range" min="0" max="1" step="0.05" value={params.warpFrequency} onChange={v => handleParamChange('warpFrequency', +v)} />
          <ParameterControl label="Warp Iterations" type="range" min="1" max="5" step="1" value={params.warpIterations} onChange={v => handleParamChange('warpIterations', +v)} />
        </>
      ))}

      {renderSection('Erosion', (
        <>
          <ParameterControl label="Apply Erosion" type="checkbox" value={params.applyErosion} onChange={v => handleParamChange('applyErosion', v)} />
          <ParameterControl label="Erosion Type" type="select" value={params.erosionType} onChange={v => handleParamChange('erosionType', v)} options={[
            { value: 'hydraulic', label: 'Hydraulic' },
            { value: 'thermal', label: 'Thermal' },
            { value: 'tectonic', label: 'Tectonic' }
          ]} />
          <ParameterControl label="Erosion Iterations" type="range" min="0" max="200" step="10" value={params.erosionIterations} onChange={v => handleParamChange('erosionIterations', +v)} />
          <ParameterControl label="Erosion Factor" type="range" min="0" max="0.2" step="0.01" value={params.erosionFactor} onChange={v => handleParamChange('erosionFactor', +v)} />
          <ParameterControl label="Erosion Radius" type="range" min="1" max="10" step="1" value={params.erosionRadius} onChange={v => handleParamChange('erosionRadius', +v)} />
        </>
      ))}

      {renderSection('Smoothing', (
        <>
          <ParameterControl label="Apply Smoothing" type="checkbox" value={params.applySmoothing} onChange={v => handleParamChange('applySmoothing', v)} />
          <ParameterControl label="Smooth Iterations" type="range" min="0" max="10" step="1" value={params.smoothIterations} onChange={v => handleParamChange('smoothIterations', +v)} />
          <ParameterControl label="Smooth Factor" type="range" min="0" max="1" step="0.05" value={params.smoothFactor} onChange={v => handleParamChange('smoothFactor', +v)} />
        </>
      ))}

      {renderSection('Texturing', (
        <>
          <ParameterControl
            label="Height Scale"
            type="range"
            min={0.1}
            max={5.0}
            step={0.1}
            value={params.heightScale}
            onChange={(value) => handleParamChange('heightScale', value)}
          />
          <ParameterControl
            label="Rock Height"
            type="range"
            min={0.1}
            max={1.0}
            step={0.1}
            value={params.rockHeight}
            onChange={(value) => handleParamChange('rockHeight', value)}
          />
          <ParameterControl
            label="Terrain Blend Sharpness"
            type="range"
            min={0.1}
            max={5.0}
            step={0.1}
            value={params.terrainBlendSharpness}
            onChange={(value) => handleParamChange('terrainBlendSharpness', value)}
          />
          <ParameterControl
            label="Moisture Scale"
            type="range"
            min={0.1}
            max={5.0}
            step={0.1}
            value={params.moistureScale}
            onChange={(value) => handleParamChange('moistureScale', value)}
          />
          <ParameterControl
            label="Moisture Noise Scale"
            type="range"
            min={0.01}
            max={1.0}
            step={0.01}
            value={params.moistureNoiseScale}
            onChange={(value) => handleParamChange('moistureNoiseScale', value)}
          />
          <ParameterControl
            label="Texture Resolution"
            type="range"
            min={0.5}
            max={6.0}
            step={0.1}
            value={params.textureResolution || 1.0}
            onChange={(value) => handleParamChange('textureResolution', value)}
          />
          <ParameterControl
            label="Gravel Intensity"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={params.gravelIntensity || 0.5}
            onChange={(value) => handleParamChange('gravelIntensity', value)}
          />
          <ParameterControl
            label="Gravel Scale"
            type="range"
            min={2}
            max={32}
            step={0.1}
            value={params.gravelScale || 12.0}
            onChange={(value) => handleParamChange('gravelScale', value)}
          />
          <ParameterControl
            label="Sediment Curvature Intensity"
            type="range"
            min={0}
            max={2}
            step={0.01}
            value={params.sedimentCurvatureIntensity || 0.5}
            onChange={(value) => handleParamChange('sedimentCurvatureIntensity', value)}
          />
        </>
      ))}

      {renderSection('Water', (
        <>
          <ParameterControl
            label="Enable Water"
            type="checkbox"
            value={params.enableWater}
            onChange={(value) => handleParamChange('enableWater', value)}
          />
          <ParameterControl
            label="Water Level"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={params.waterLevel}
            onChange={(value) => handleParamChange('waterLevel', value)}
          />
        </>
      ))}

      {renderSection('Scatter (GeoScatter)', (
        <>
          <ParameterControl
            label="Enable Scatter"
            type="checkbox"
            value={params.scatterEnabled}
            onChange={v => handleParamChange('scatterEnabled', v)}
            description="Enable procedural scattering of objects (e.g. trees, rocks)"
          />
          {params.scatterEnabled && (
            <>
              <ParameterControl
                label="Scatter Type"
                type="select"
                value={params.scatterType}
                onChange={v => handleParamChange('scatterType', v)}
                options={[
                  { value: 'trees', label: 'Trees' },
                  { value: 'rocks', label: 'Rocks' },
                  { value: 'grass', label: 'Grass' }
                ]}
                description="Type of object to scatter."
              />
              <ParameterControl
                label="Scatter Density"
                type="range"
                min={0.01}
                max={1.0}
                step={0.01}
                value={params.scatterDensity}
                onChange={v => handleParamChange('scatterDensity', +v)}
                description="How densely to scatter objects."
              />
              <ParameterControl
                label="Point Radius"
                type="range"
                min={1}
                max={20}
                step={1}
                value={params.scatterPointRadius}
                onChange={v => handleParamChange('scatterPointRadius', +v)}
                description="Minimum grid distance between points (higher = fewer objects)."
              />
              <ParameterControl
                label="Scatter Scale"
                type="range"
                min={0.05}
                max={1.0}
                step={0.01}
                value={params.scatterScale}
                onChange={v => handleParamChange('scatterScale', +v)}
                description="Base scale of scattered objects."
              />
              <ParameterControl
                label="Scatter Jitter"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={params.scatterJitter}
                onChange={v => handleParamChange('scatterJitter', +v)}
                description="Maximum random offset for each point (breaks up grid)."
              />
              <ParameterControl
                label="Max Slope (degrees)"
                type="range"
                min={0}
                max={60}
                step={1}
                value={params.scatterMaxSlopeDeg}
                onChange={v => handleParamChange('scatterMaxSlopeDeg', +v)}
                description="Maximum allowed slope angle for scatter points (lower = avoid steep areas)."
              />
              <ParameterControl
                label="Mask Threshold"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={params.scatterMaskThreshold}
                onChange={v => handleParamChange('scatterMaskThreshold', +v)}
                description="Height threshold for scatter mask."
              />
              <ParameterControl
                label="Scatter Seed"
                type="number"
                min={0}
                max={99999}
                step={1}
                value={params.scatterSeed}
                onChange={v => handleParamChange('scatterSeed', +v)}
                description="Random seed for reproducible scatter."
              />
              <ParameterControl
                label="Scatter On"
                type="select"
                value={params.scatterOn}
                onChange={v => handleParamChange('scatterOn', v)}
                options={[
                  { value: 'all', label: 'All Terrain' },
                  { value: 'mountain', label: 'Mountains' },
                  { value: 'valley', label: 'Valleys' },
                  { value: 'plain', label: 'Plains' }
                ]}
                description="Which terrain type to scatter on."
              />
              <ParameterControl
                label="Debug Scatter Mask"
                type="checkbox"
                value={params.scatterDebug}
                onChange={v => handleParamChange('scatterDebug', v)}
                description="Show scatter mask as red dots instead of trees."
              />
            </>
          )}
        </>
      ))}

      {renderSection('Lighting', (
        <>
          <ParameterControl label="Sun Intensity" type="range" min="0" max="2" step="0.1" value={params.sunIntensity} onChange={v => handleParamChange('sunIntensity', +v)} />
          <ParameterControl label="Sun Elevation" type="range" min="0" max="90" step="1" value={params.sunElevation} onChange={v => handleParamChange('sunElevation', +v)} />
          <ParameterControl label="Sun Azimuth" type="range" min="0" max="360" step="1" value={params.sunAzimuth} onChange={v => handleParamChange('sunAzimuth', +v)} />
        </>
      ))}
    </div>
  );
};

SettingsPanel.propTypes = {
  params: PropTypes.shape({
    width: PropTypes.number.isRequired,
    height: PropTypes.number.isRequired,
    widthSegments: PropTypes.number.isRequired,
    heightSegments: PropTypes.number.isRequired,
    amplitude: PropTypes.number.isRequired,
    frequency: PropTypes.number.isRequired,
    octaves: PropTypes.number.isRequired,
    lacunarity: PropTypes.number.isRequired,
    gain: PropTypes.number.isRequired,
    ridged: PropTypes.bool.isRequired,
    ridgedOffset: PropTypes.number.isRequired,
    useDomainWarp: PropTypes.bool.isRequired,
    warpType: PropTypes.string.isRequired,
    warpStrength: PropTypes.number.isRequired,
    warpFrequency: PropTypes.number.isRequired,
    warpIterations: PropTypes.number.isRequired,
    applyErosion: PropTypes.bool.isRequired,
    erosionType: PropTypes.string.isRequired,
    erosionIterations: PropTypes.number.isRequired,
    erosionFactor: PropTypes.number.isRequired,
    erosionRadius: PropTypes.number.isRequired,
    applySmoothing: PropTypes.bool.isRequired,
    smoothIterations: PropTypes.number.isRequired,
    smoothFactor: PropTypes.number.isRequired,
    heightScale: PropTypes.number.isRequired,
    rockHeight: PropTypes.number.isRequired,
    terrainBlendSharpness: PropTypes.number.isRequired,
    moistureScale: PropTypes.number.isRequired,
    moistureNoiseScale: PropTypes.number.isRequired,
    textureResolution: PropTypes.number.isRequired,
    gravelIntensity: PropTypes.number.isRequired,
    gravelScale: PropTypes.number.isRequired,
    sedimentCurvatureIntensity: PropTypes.number.isRequired,
    enableWater: PropTypes.bool.isRequired,
    waterLevel: PropTypes.number.isRequired,
    sunIntensity: PropTypes.number.isRequired,
    sunElevation: PropTypes.number.isRequired,
    sunAzimuth: PropTypes.number.isRequired,
    scatterEnabled: PropTypes.bool.isRequired,
    scatterType: PropTypes.string.isRequired,
    scatterDensity: PropTypes.number.isRequired,
    scatterPointRadius: PropTypes.number.isRequired,
    scatterMaskThreshold: PropTypes.number.isRequired,
    scatterSeed: PropTypes.number.isRequired,
    scatterOn: PropTypes.string.isRequired,
    scatterDebug: PropTypes.bool.isRequired
  }).isRequired,
  onParamChange: PropTypes.func.isRequired,
  onReset: PropTypes.func.isRequired
};

export default SettingsPanel; 