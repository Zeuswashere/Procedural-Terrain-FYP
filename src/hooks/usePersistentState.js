import { useState, useEffect } from 'react';

const usePersistentState = (key, defaultValue) => {
  // Get initial value from localStorage or use defaultValue
  const [state, setState] = useState(() => {
    const storedValue = localStorage.getItem(key);
    if (storedValue) {
      try {
        return JSON.parse(storedValue);
      } catch (error) {
        console.error('Error parsing stored value:', error);
        return defaultValue;
      }
    }
    return defaultValue;
  });

  // Update localStorage when state changes
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(state));
  }, [key, state]);

  return [state, setState];
};

export default usePersistentState; 