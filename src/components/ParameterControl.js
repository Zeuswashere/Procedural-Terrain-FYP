import React from 'react';

const ParameterControl = ({ 
  label, 
  type, 
  value, 
  onChange, 
  options, 
  min, 
  max, 
  step 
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
  
  return (
    <div style={{ marginBottom: '15px' }}>
      <label style={{ display: 'block', marginBottom: '5px', color: '#d4d4d4' }}>
        {label}:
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
    </div>
  );
};

export default ParameterControl; 