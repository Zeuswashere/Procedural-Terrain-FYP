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
            onChange={(value) => handleParamChange('heightScale', +value)}
          />
          <ParameterControl
            label="Rock Height"
            type="range"
            min={0.1}
            max={1.0}
            step={0.1}
            value={params.rockHeight}
            onChange={(value) => handleParamChange('rockHeight', +value)}
          />
          <ParameterControl
            label="Terrain Blend Sharpness"
            type="range"
            min={0.1}
            max={5.0}
            step={0.1}
            value={params.terrainBlendSharpness}
            onChange={(value) => handleParamChange('terrainBlendSharpness', +value)}
          />
          <ParameterControl
            label="Moisture Scale"
            type="range"
            min={0.1}
            max={5.0}
            step={0.1}
            value={params.moistureScale}
            onChange={(value) => handleParamChange('moistureScale', +value)}
          />
          <ParameterControl
            label="Moisture Noise Scale"
            type="range"
            min={0.01}
            max={1.0}
            step={0.01}
            value={params.moistureNoiseScale}
            onChange={(value) => handleParamChange('moistureNoiseScale', +value)}
          />
          <ParameterControl
            label="Texture Resolution"
            type="range"
            min={0.5}
            max={6.0}
            step={0.1}
            value={params.textureResolution || 1.0}
            onChange={(value) => handleParamChange('textureResolution', +value)}
          />
          <ParameterControl
            label="Gravel Intensity"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={params.gravelIntensity || 0.5}
            onChange={(value) => handleParamChange('gravelIntensity', +value)}
          />
          <ParameterControl
            label="Gravel Scale"
            type="range"
            min={2}
            max={32}
            step={0.1}
            value={params.gravelScale || 12.0}
            onChange={(value) => handleParamChange('gravelScale', +value)}
          />
          <ParameterControl
            label="Sediment Curvature Intensity"
            type="range"
            min={0}
            max={2}
            step={0.01}
            value={params.sedimentCurvatureIntensity || 0.5}
            onChange={(value) => handleParamChange('sedimentCurvatureIntensity', +value)}
          />
          <ParameterControl
            label="Albedo Map URL"
            type="text"
            value={params.albedoMapUrl || ''}
            onChange={v => handleParamChange('albedoMapUrl', v)}
            description="Diffuse/albedo texture URL (leave blank for default)"
          />
          <ParameterControl
            label="Normal Map URL"
            type="text"
            value={params.normalMapUrl || ''}
            onChange={v => handleParamChange('normalMapUrl', v)}
            description="Normal map texture URL (leave blank for default)"
          />
          <ParameterControl
            label="Roughness Map URL"
            type="text"
            value={params.roughnessMapUrl || ''}
            onChange={v => handleParamChange('roughnessMapUrl', v)}
            description="Roughness map texture URL (leave blank for default)"
          />
          <ParameterControl
            label="Displacement Map URL"
            type="text"
            value={params.displacementMapUrl || ''}
            onChange={v => handleParamChange('displacementMapUrl', v)}
            description="Displacement/height map texture URL (leave blank for default)"
          />
          <ParameterControl
            label="Texture Scale"
            type="number"
            min={0.1}
            max={10}
            step={0.1}
            value={params.textureScale || 1.0}
            onChange={v => handleParamChange('textureScale', +v)}
            description="How many times the texture repeats across the terrain."
          />
          <ParameterControl
            label="Normal Map Strength"
            type="number"
            min={0}
            max={5}
            step={0.05}
            value={params.normalMapStrength || 1.0}
            onChange={v => handleParamChange('normalMapStrength', +v)}
            description="Multiplier for the normal map effect."
          />
          <ParameterControl
            label="Displacement Map Strength"
            type="number"
            min={0}
            max={2}
            step={0.01}
            value={params.displacementScale || 0.2}
            onChange={v => handleParamChange('displacementScale', +v)}
            description="Multiplier for the displacement/height map effect."
          />
          <ParameterControl
            label="Roughness Multiplier"
            type="number"
            min={0}
            max={2}
            step={0.01}
            value={params.roughnessMultiplier || 1.0}
            onChange={v => handleParamChange('roughnessMultiplier', +v)}
            description="Adjusts the overall roughness."
          />
          <ParameterControl
            label="Albedo Intensity"
            type="number"
            min={0}
            max={1}
            step={0.01}
            value={params.albedoIntensity || 0.6}
            onChange={v => handleParamChange('albedoIntensity', +v)}
            description="Blend between procedural and texture color (0 = procedural, 1 = texture)."
          />
        </>
      ))}

      {renderSection('Water', (
        <>
          <ParameterControl
            label="Enable Water"
            type="checkbox"
            value={params.enableWater}
            onChange={(value) => handleParamChange('enableWater', +value)}
          />
          <ParameterControl
            label="Water Level"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={params.waterLevel}
            onChange={(value) => handleParamChange('waterLevel', +value)}
          />
        </>
      ))}

      {renderSection('Scatter Layers', (
        <>
          {(() => {
            const scatterLayers = Array.isArray(params.scatterLayers) ? params.scatterLayers : [];
            return scatterLayers.map((layer, idx) => (
              <div key={layer.id} style={{
                border: '1px solid #444',
                borderRadius: '6px',
                marginBottom: '12px',
                padding: '10px',
                background: layer.enabled ? '#232323' : '#181818',
                opacity: layer.enabled ? 1 : 0.5
              }}>
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: 6 }}>
                  <input
                    type="checkbox"
                    checked={layer.enabled}
                    onChange={e => {
                      const newLayers = params.scatterLayers.slice();
                      newLayers[idx] = { ...layer, enabled: e.target.checked };
                      handleParamChange('scatterLayers', newLayers);
                    }}
                    style={{ marginRight: 8 }}
                  />
                  <input
                    type="text"
                    value={layer.label}
                    onChange={e => {
                      const newLayers = params.scatterLayers.slice();
                      newLayers[idx] = { ...layer, label: e.target.value };
                      handleParamChange('scatterLayers', newLayers);
                    }}
                    style={{ width: 80, marginRight: 8, background: 'transparent', color: '#fff', border: '1px solid #555', borderRadius: 3, padding: '2px 4px' }}
                  />
                  <select
                    value={layer.objectType}
                    onChange={e => {
                      const newLayers = params.scatterLayers.slice();
                      newLayers[idx] = { ...layer, objectType: e.target.value };
                      handleParamChange('scatterLayers', newLayers);
                    }}
                    style={{ marginRight: 8 }}
                  >
                    <option value="tree">Tree</option>
                    <option value="rock">Rock</option>
                    <option value="grass">Grass</option>
                  </select>
                  <select
                    value={layer.scatterOn}
                    onChange={e => {
                      const newLayers = params.scatterLayers.slice();
                      newLayers[idx] = { ...layer, scatterOn: e.target.value };
                      handleParamChange('scatterLayers', newLayers);
                    }}
                    style={{ marginRight: 8 }}
                  >
                    <option value="all">All Terrain</option>
                    <option value="mountain">Mountains</option>
                    <option value="valley">Valleys</option>
                    <option value="plain">Plains</option>
                  </select>
                  <button
                    onClick={() => {
                      const newLayers = params.scatterLayers.slice();
                      newLayers.splice(idx, 1);
                      handleParamChange('scatterLayers', newLayers);
                    }}
                    style={{ marginLeft: 'auto', color: '#f55', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 'bold', fontSize: 18 }}
                    title="Remove layer"
                  >
                    ×
                  </button>
                </div>
                {/* Advanced controls (expand/collapse) */}
                <details style={{ marginTop: 4 }}>
                  <summary style={{ color: '#aaa', cursor: 'pointer' }}>Advanced</summary>
                  <div style={{ marginTop: 8 }}>
                    <ParameterControl label="Density" type="range" min={0.01} max={1.0} step={0.01} value={layer.density} onChange={v => {
                      const newLayers = params.scatterLayers.slice();
                      newLayers[idx] = { ...layer, density: +v };
                      handleParamChange('scatterLayers', newLayers);
                    }} description="How densely to scatter objects." />
                    <ParameterControl label="Point Radius" type="range" min={1} max={20} step={1} value={layer.pointRadius} onChange={v => {
                      const newLayers = params.scatterLayers.slice();
                      newLayers[idx] = { ...layer, pointRadius: +v };
                      handleParamChange('scatterLayers', newLayers);
                    }} description="Minimum grid distance between points (higher = fewer objects)." />
                    <ParameterControl label="Scale" type="range" min={0.05} max={1.0} step={0.01} value={layer.scale} onChange={v => {
                      const newLayers = params.scatterLayers.slice();
                      newLayers[idx] = { ...layer, scale: +v };
                      handleParamChange('scatterLayers', newLayers);
                    }} description="Base scale of scattered objects." />
                    <ParameterControl label="Jitter" type="range" min={0} max={1} step={0.01} value={layer.jitter} onChange={v => {
                      const newLayers = params.scatterLayers.slice();
                      newLayers[idx] = { ...layer, jitter: +v };
                      handleParamChange('scatterLayers', newLayers);
                    }} description="Maximum random offset for each point (breaks up grid)." />
                    <ParameterControl label="Max Slope (degrees)" type="range" min={0} max={60} step={1} value={layer.maxSlopeDeg} onChange={v => {
                      const newLayers = params.scatterLayers.slice();
                      newLayers[idx] = { ...layer, maxSlopeDeg: +v };
                      handleParamChange('scatterLayers', newLayers);
                    }} description="Maximum allowed slope angle for scatter points (lower = avoid steep areas)." />
                    <ParameterControl label="Mask Threshold" type="range" min={0} max={1} step={0.01} value={layer.maskThreshold} onChange={v => {
                      const newLayers = params.scatterLayers.slice();
                      newLayers[idx] = { ...layer, maskThreshold: +v };
                      handleParamChange('scatterLayers', newLayers);
                    }} description="Height threshold for scatter mask." />
                    <ParameterControl label="Seed" type="number" min={0} max={99999} step={1} value={layer.seed} onChange={v => {
                      const newLayers = params.scatterLayers.slice();
                      newLayers[idx] = { ...layer, seed: +v };
                      handleParamChange('scatterLayers', newLayers);
                    }} description="Random seed for reproducible scatter." />
                    <ParameterControl label="Debug" type="checkbox" value={layer.debug} onChange={v => {
                      const newLayers = params.scatterLayers.slice();
                      newLayers[idx] = { ...layer, debug: v };
                      handleParamChange('scatterLayers', newLayers);
                    }} description="Show scatter mask as red dots instead of objects." />
                    <ParameterControl label="Max Points" type="number" min={10} max={10000} step={10} value={layer.maxPoints || 2000} onChange={v => {
                      const newLayers = params.scatterLayers.slice();
                      newLayers[idx] = { ...layer, maxPoints: +v };
                      handleParamChange('scatterLayers', newLayers);
                    }} description="Maximum number of points to scatter (prevents browser lockups)." />
                    {/* Negative Affinity Controls */}
                    <ParameterControl
                      label="Negative Affinity Type"
                      type="select"
                      value={layer.negativeAffinityType || ''}
                      onChange={v => {
                        const newLayers = params.scatterLayers.slice();
                        newLayers[idx] = { ...layer, negativeAffinityType: v };
                        handleParamChange('scatterLayers', newLayers);
                      }}
                      options={params.scatterLayers
                        .filter((l, i) => i !== idx)
                        .map(l => ({ value: l.objectType, label: l.label || l.objectType }))
                        .concat([{ value: '', label: 'None' }])}
                      description="Avoid placing this layer near another type."
                    />
                    <ParameterControl
                      label="Negative Affinity Radius"
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={layer.negativeAffinityRadius || 0}
                      onChange={v => {
                        const newLayers = params.scatterLayers.slice();
                        newLayers[idx] = { ...layer, negativeAffinityRadius: +v };
                        handleParamChange('scatterLayers', newLayers);
                      }}
                      description="How far from the other type to avoid (as a fraction of its point radius)."
                    />
                  </div>
                </details>
              </div>
            ));
          })()}
          <button
            onClick={() => {
              const scatterLayers = Array.isArray(params.scatterLayers) ? params.scatterLayers : [];
              const nextId = scatterLayers.length > 0 ? Math.max(...scatterLayers.map(l => l.id)) + 1 : 1;
              const newLayer = {
                id: nextId,
                enabled: true,
                label: `Layer ${nextId}`,
                objectType: 'tree',
                scatterOn: 'all',
                density: 0.2,
                pointRadius: 2,
                scale: 0.2,
                jitter: 0.4,
                maxSlopeDeg: 45,
                maskThreshold: 0.5,
                seed: 42,
                debug: false,
                maxPoints: 2000
              };
              handleParamChange('scatterLayers', [...scatterLayers, newLayer]);
            }}
            style={{ width: '100%', padding: '8px', background: '#333', color: '#fff', border: '1px solid #555', borderRadius: 4, cursor: 'pointer', marginTop: 8 }}
          >
            + Add Scatter Layer
          </button>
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
    scatterLayers: PropTypes.array.isRequired
  }).isRequired,
  onParamChange: PropTypes.func.isRequired,
  onReset: PropTypes.func.isRequired
};

export default SettingsPanel; 