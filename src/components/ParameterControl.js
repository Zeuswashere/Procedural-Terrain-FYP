import React from 'react';
import PropTypes from 'prop-types';

const ParameterControl = ({ 
  label, 
  type, 
  value, 
  onChange, 
  options = [], 
  min = undefined, 
  max = undefined, 
  step = undefined, 
  description = undefined 
}) => {
  const inputStyle = { 
    width: '100%',
    padding: '5px',
    backgroundColor: '#333',
    border: '1px solid #444',
    color: '#fff'
  };

  const numberInputStyle = {
    ...inputStyle,
    width: '60px',
    marginLeft: '10px'
  };

  const labelStyle = {
    display: 'block',
    marginBottom: '5px',
    color: '#d4d4d4'
  };

  const descriptionStyle = {
    fontSize: '0.8em',
    color: '#888',
    marginTop: '2px',
    marginBottom: '5px'
  };
  
  return (
    <div style={{ marginBottom: '15px' }}>
      <label style={labelStyle}>
        {label}
        {description && <div style={descriptionStyle}>{description}</div>}
        {type === 'range' && (
          <div style={{ display: 'flex', alignItems: 'center', marginTop: '5px' }}>
            <input 
              type="range" 
              min={min} 
              max={max} 
              step={step} 
              value={value} 
              onChange={e => onChange(e.target.value)} 
              style={{ flex: 1, marginRight: '10px' }} 
            />
            <input
              type="number"
              min={min}
              max={max}
              step={step}
              value={value}
              onChange={e => onChange(e.target.value)}
              style={numberInputStyle}
            />
          </div>
        )}
      </label>
      
      {type === 'number' && (
        <input 
          type="number" 
          min={min} 
          max={max} 
          step={step}
          value={value} 
          onChange={e => onChange(e.target.value)} 
          style={inputStyle} 
        />
      )}
      
      {type === 'checkbox' && (
        <input 
          type="checkbox" 
          checked={value} 
          onChange={e => onChange(e.target.checked)} 
          style={{ marginLeft: '10px' }} 
        />
      )}
      
      {type === 'select' && (
        <select 
          value={value} 
          onChange={e => onChange(e.target.value)} 
          style={inputStyle}
        >
          {options.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
      
      {type === 'color' && (
        <input 
          type="color" 
          value={value} 
          onChange={e => onChange(e.target.value)} 
          style={{ ...inputStyle, height: '30px', cursor: 'pointer' }} 
        />
      )}
      
      {type === 'text' && (
        <input
          type="text"
          value={value}
          onChange={e => onChange(e.target.value)}
          style={inputStyle}
        />
      )}
    </div>
  );
};

ParameterControl.propTypes = {
  label: PropTypes.string.isRequired,
  type: PropTypes.oneOf(['range', 'number', 'checkbox', 'select', 'color', 'text']).isRequired,
  value: PropTypes.oneOfType([
    PropTypes.number,
    PropTypes.string,
    PropTypes.bool
  ]).isRequired,
  onChange: PropTypes.func.isRequired,
  options: PropTypes.arrayOf(
    PropTypes.shape({
      value: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired
    })
  ),
  min: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  max: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  step: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  description: PropTypes.string
};

export default ParameterControl; 