import { useEffect, useRef } from 'react';

/** 8x8 ordered Bayer matrix, the same ramp the launch site uses for its dither fields. */
const BAYER = [
  [0, 32, 8, 40, 2, 34, 10, 42], [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38], [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41], [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37], [63, 31, 55, 23, 61, 29, 53, 21],
];

type Mode = 'glow' | 'mist';

/**
 * A static, painted-once 1-bit dither field. No animation runs here, so the
 * panel respects reduced motion without a media query branch.
 */
export function DitherGlow({ mode = 'glow', color = '#4ADE80', pixel = 3, className = '' }: { mode?: Mode; color?: string; pixel?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    const draw = () => {
      const context = canvas.getContext('2d');
      if (!context) return;
      const width = Math.max(1, Math.ceil(canvas.clientWidth / pixel));
      const height = Math.max(1, Math.ceil(canvas.clientHeight / pixel));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      context.clearRect(0, 0, width, height);
      context.fillStyle = color;
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const nx = (x + 0.5) / width;
          const ny = (y + 0.5) / height;
          let density: number;
          if (mode === 'mist') {
            const edge = Math.min(1, Math.min(nx, 1 - nx) * 3.4);
            density = Math.pow(Math.max(0, 1 - ny / 0.74), 1.5) * (0.55 + 0.45 * edge);
          } else {
            const dx = (nx - 0.5) * 2;
            const dy = (ny - 0.5) * 2;
            const distance = Math.sqrt(dx * dx * 0.52 + dy * dy * 1.7);
            density = Math.pow(Math.max(0, 1 - distance * 0.94), 0.8);
          }
          if (density * 64 > BAYER[y % 8]![x % 8]! + 0.5) context.fillRect(x, y, 1, 1);
        }
      }
    };

    draw();
    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(draw);
      observer.observe(canvas);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [mode, color, pixel]);

  return <canvas ref={ref} aria-hidden="true" className={`dither-field ${className}`} />;
}
