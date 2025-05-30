import { useState, useEffect } from 'react';
import * as THREE from 'three';

const usePersistentState = (key, defaultValue) => {
  // Get initial value from localStorage or use defaultValue
  const [state, setState] = useState(() => {
    const storedValue = localStorage.getItem(key);
    if (storedValue) {
      try {
        const parsedValue = JSON.parse(storedValue);
        // Ensure color values are initialized with defaults if missing
        if (!parsedValue.desertColor) parsedValue.desertColor = new THREE.Color(0.76, 0.7, 0.5);
        if (!parsedValue.grassColor) parsedValue.grassColor = new THREE.Color(0.2, 0.5, 0.1);
        if (!parsedValue.rockColor) parsedValue.rockColor = new THREE.Color(0.5, 0.5, 0.5);
        if (!parsedValue.snowColor) parsedValue.snowColor = new THREE.Color(0.9, 0.9, 0.95);
        
        // Convert string color values to THREE.Color objects
        if (typeof parsedValue.desertColor === 'string') parsedValue.desertColor = new THREE.Color(parsedValue.desertColor);
        if (typeof parsedValue.grassColor === 'string') parsedValue.grassColor = new THREE.Color(parsedValue.grassColor);
        if (typeof parsedValue.rockColor === 'string') parsedValue.rockColor = new THREE.Color(parsedValue.rockColor);
        if (typeof parsedValue.snowColor === 'string') parsedValue.snowColor = new THREE.Color(parsedValue.snowColor);
        
        // Merge with defaults to ensure all keys are present
        return { ...defaultValue, ...parsedValue };
      } catch (error) {
        console.error('Error parsing stored value:', error);
        return defaultValue;
      }
    }
    return defaultValue;
  });

  // Update localStorage when state changes
  useEffect(() => {
    const valueToStore = { ...state };
    // Convert THREE.Color objects to hex strings for storage
    if (valueToStore.desertColor) valueToStore.desertColor = valueToStore.desertColor.getHexString();
    if (valueToStore.grassColor) valueToStore.grassColor = valueToStore.grassColor.getHexString();
    if (valueToStore.rockColor) valueToStore.rockColor = valueToStore.rockColor.getHexString();
    if (valueToStore.snowColor) valueToStore.snowColor = valueToStore.snowColor.getHexString();
    localStorage.setItem(key, JSON.stringify(valueToStore));
  }, [key, state]);

  return [state, setState];
};

export default usePersistentState; 