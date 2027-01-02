import { useEffect, useRef } from 'react';

export default function WaveGrid({
  color = 'rgba(110, 185, 240, 0.45)',
  spacing = 26,
  amplitude = 9,
  speed = 0.0014,
  dotSize = 1.6,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let rafId = 0;

    function resize() {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw(time) {
      ctx.clearRect(0, 0, width, height);
      const t = time * speed;
      const cols = Math.ceil(width / spacing) + 2;
      const rows = Math.ceil(height / spacing) + 2;

      for (let r = -1; r < rows; r++) {
        for (let c = -1; c < cols; c++) {
          const baseX = c * spacing;
          const baseY = r * spacing;
          const wave = Math.sin(c * 0.42 + t) * Math.cos(r * 0.36 + t * 0.85);
          const y = baseY + wave * amplitude;
          const radius = dotSize * (0.78 + (wave + 1) * 0.24);
          ctx.globalAlpha = 0.32 + (wave + 1) * 0.34;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(baseX, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    resize();
    if (prefersReduced) {
      draw(0);
      return;
    }

    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);

    function loop(ts) {
      draw(ts);
      rafId = requestAnimationFrame(loop);
    }
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [color, spacing, amplitude, speed, dotSize]);

  return <canvas ref={canvasRef} className="wave-grid-canvas" aria-hidden="true" />;
}

export function DarkWave({
  color = 'rgba(220, 185, 218, 0.52)',
  spacing = 22,
  amplitude = 6,
  speed = 0.0014,
  dotSize = 1.4,
}) {
  return (
    <div className="dark-wave-clip" aria-hidden="true">
      <WaveGrid color={color} spacing={spacing} amplitude={amplitude} speed={speed} dotSize={dotSize} />
    </div>
  );
}
