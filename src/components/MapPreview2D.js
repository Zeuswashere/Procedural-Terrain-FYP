import React, { useRef, useEffect } from 'react';

const MapPreview2D = ({ map, width, height, label }) => {
  const canvasRef = useRef();
  useEffect(() => {
    if (!map || !width || !height) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const imgData = ctx.createImageData(width, height);
    let min = Infinity, max = -Infinity;
    for (let i = 0; i < map.length; i++) {
      if (map[i] < min) min = map[i];
      if (map[i] > max) max = map[i];
    }
    for (let i = 0; i < map.length; i++) {
      let v = (map[i] - min) / (max - min + 1e-8);
      v = Math.max(0, Math.min(1, v));
      const c = Math.round(v * 255);
      imgData.data[i * 4 + 0] = c;
      imgData.data[i * 4 + 1] = c;
      imgData.data[i * 4 + 2] = c;
      imgData.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
  }, [map, width, height]);
  return (
    <div style={{ background: '#222', borderRadius: 8, padding: 8, boxShadow: '0 2px 8px #0008', color: '#fff', fontSize: 13 }}>
      <div style={{ marginBottom: 4, textAlign: 'center', fontWeight: 600 }}>{label}</div>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{ width: 200, height: 200, display: 'block', borderRadius: 4, background: '#111' }}
      />
    </div>
  );
};

export default MapPreview2D; 