import { useEffect, useRef } from 'react';

const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const MIST = '.:-=+*';

function hexRgb(h: string): [number, number, number] {
  const n = parseInt(h.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function noise(x: number, y: number, t: number) {
  return 0.5
    + 0.22 * Math.sin(x * 2.1 + t * 0.35 + Math.sin(y * 1.3 + t * 0.2))
    + 0.16 * Math.sin(y * 2.7 - t * 0.28 + Math.cos(x * 1.7 - t * 0.15))
    + 0.12 * Math.sin((x + y) * 3.9 + t * 0.5);
}

function useAnim(ref: React.RefObject<HTMLCanvasElement | null>, setup: (c: HTMLCanvasElement) => { resize: () => void; frame: (t: number) => void } | null, deps: unknown[]) {
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const runner = setup(canvas);
    if (!runner) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last = 0;
    let visible = true;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || t - last < 1000 / 22) return;
      last = t;
      runner.frame(t / 1000);
    };
    const onResize = () => { runner.resize(); runner.frame(performance.now() / 1000); };
    onResize();
    const ro = new ResizeObserver(onResize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => { visible = Boolean(entry?.isIntersecting); });
    io.observe(canvas);
    if (!reduce) raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

type Shape = 'halo' | 'mist' | 'horizon';

/** Slow noise, quantized through a 4x4 Bayer matrix, with sparse drifting characters. */
export function LivingDitherField({ shape = 'mist', color = '#4ADE80', pixel = 3, intensity = 1, ascii = true, className = '' }: { shape?: Shape; color?: string; pixel?: number; intensity?: number; ascii?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useAnim(ref, canvas => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const [r, g, b] = hexRgb(color);
    const off = document.createElement('canvas');
    const offCtx = off.getContext('2d');
    if (!offCtx) return null;
    let w = 1;
    let h = 1;
    let W = 1;
    let H = 1;
    let dpr = 1;
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      w = Math.max(1, Math.ceil(W / pixel));
      h = Math.max(1, Math.ceil(H / pixel));
      off.width = w;
      off.height = h;
      canvas.width = Math.max(1, W * dpr);
      canvas.height = Math.max(1, H * dpr);
    };
    const field = (nx: number, ny: number, t: number) => {
      const n = noise(nx * 3, ny * 3, t);
      let v: number;
      if (shape === 'halo') {
        const hx = (nx - 0.5) * 2;
        const hy = (ny - 0.5) * 2;
        // Radial term: full along the middle of every side, black by the corners,
        // so the mist can never trace a rectangle.
        const rho = Math.sqrt(hx * hx + hy * hy);
        const radial = Math.max(0, Math.min(1, (1.38 - rho) / 0.46));
        // Gutter term, as a share of each axis, blended with a soft minimum so the
        // inner silhouette rounds off instead of meeting at 90 degrees.
        const angle = Math.atan2(hy, hx);
        // Even harmonics only, so the silhouette stays mirrored top to bottom.
        const breath = 1 + 0.09 * Math.cos(angle * 2) + 0.05 * Math.cos(angle * 4);
        const gx = Math.max(1e-4, Math.min(nx, 1 - nx) / (0.06 * breath));
        const gy = Math.max(1e-4, Math.min(ny, 1 - ny) / (0.105 * breath));
        const shell = Math.min(1, Math.pow(Math.pow(gx, -3) + Math.pow(gy, -3), -1 / 3));
        // Steep ease-out so the dots thin into pure black instead of ending on an edge.
        v = Math.pow(shell, 2.2) * radial * 0.8 * (0.4 + 0.7 * n);
      } else if (shape === 'horizon') {
        v = Math.pow(ny, 1.5) * (0.5 + 0.7 * n);
      } else {
        v = Math.pow(ny, 1.3) * (0.35 + 0.8 * n) * Math.min(1, Math.min(nx, 1 - nx) * 6);
      }
      return Math.min(1, Math.max(0, v * intensity));
    };
    const frame = (t: number) => {
      const image = offCtx.createImageData(w, h);
      const data = image.data;
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const v = field(x / w, y / h, t);
          const threshold = (B4[y % 4]![x % 4]! + 0.5) / 16;
          const index = (y * w + x) * 4;
          if (v > threshold) {
            data[index] = r;
            data[index + 1] = g;
            data[index + 2] = b;
            data[index + 3] = v > threshold + 0.35 ? 255 : 150;
          } else if (v > threshold * 0.5) {
            // The soft bed behind the dots fades with density. Painted at full
            // alpha it became a solid rectangle that read as a hard border.
            data[index] = 24;
            data[index + 1] = 28;
            data[index + 2] = 26;
            data[index + 3] = Math.round(255 * Math.min(1, v * 4));
          }
        }
      }
      offCtx.putImageData(image, 0, 0);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, 0, 0, w * pixel * dpr, h * pixel * dpr);
      if (!ascii) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cell = 14;
      ctx.font = '11px "JetBrains Mono Variable", monospace';
      for (let y = 0; y < H; y += cell) {
        for (let x = 0; x < W; x += cell) {
          const seed = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
          const random = seed - Math.floor(seed);
          if (random > 0.07) continue;
          const drift = x + Math.sin(t * 0.3 + y * 0.02) * 10;
          const v = field(drift / W, y / H, t);
          if (v < 0.12) continue;
          ctx.fillStyle = `rgba(${r},${g},${b},${0.25 + v * 0.5})`;
          ctx.fillText(MIST.charAt(Math.min(MIST.length - 1, Math.floor(v * MIST.length))), drift, y);
        }
      }
    };
    return { resize, frame };
  }, [shape, color, pixel, intensity, ascii]);
  return <canvas ref={ref} aria-hidden className={`block h-full w-full ${className}`} />;
}

/** Huge dithered wordmark, cropped at the bottom, with a pulsing orb over the dot of the i. */
export function DitherWordmark({ word = 'bonsai', className = '' }: { word?: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useAnim(ref, canvas => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const pixel = 4;
    const off = document.createElement('canvas');
    const offCtx = off.getContext('2d');
    if (!offCtx) return null;
    let w = 1;
    let h = 1;
    let dpr = 1;
    let mask = new Float32Array(0);
    let orb = { x: 0, y: 0, r: 1 };
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = canvas.clientWidth;
      const H = canvas.clientHeight;
      w = Math.max(1, Math.ceil(W / pixel));
      h = Math.max(1, Math.ceil(H / pixel));
      off.width = w;
      off.height = h;
      canvas.width = Math.max(1, W * dpr);
      canvas.height = Math.max(1, H * dpr);
      const measure = document.createElement('canvas');
      measure.width = w;
      measure.height = h;
      const m = measure.getContext('2d');
      if (!m) return;
      let size = h * 1.25;
      m.font = `500 ${size}px "Inter Tight Variable", sans-serif`;
      const textWidth = m.measureText(word).width;
      if (textWidth > w * 0.8) {
        size *= (w * 0.8) / textWidth;
        m.font = `500 ${size}px "Inter Tight Variable", sans-serif`;
      }
      const full = m.measureText(word).width;
      const x0 = (w - full) / 2;
      const base = h + size * 0.08;
      m.fillStyle = '#fff';
      m.textBaseline = 'alphabetic';
      m.fillText(word, x0, base);
      const iIndex = word.lastIndexOf('i');
      if (iIndex >= 0) {
        const before = m.measureText(word.slice(0, iIndex)).width;
        const iWidth = m.measureText('i').width;
        orb = { x: x0 + before + iWidth / 2, y: base - size * 0.7, r: size * 0.075 };
      }
      const data = m.getImageData(0, 0, w, h).data;
      mask = new Float32Array(w * h);
      for (let i = 0; i < w * h; i += 1) mask[i] = (data[i * 4 + 3] ?? 0) / 255;
    };
    const frame = (t: number) => {
      const image = offCtx.createImageData(w, h);
      const data = image.data;
      const pulse = 1 + 0.12 * Math.sin(t * 1.6);
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const index = (y * w + x) * 4;
          const threshold = (B4[y % 4]![x % 4]! + 0.5) / 16;
          const distance = Math.hypot(x - orb.x, y - orb.y);
          const glow = Math.max(0, 1 - distance / (orb.r * 5.5 * pulse));
          const core = distance < orb.r * pulse;
          const alpha = mask[y * w + x] ?? 0;
          if (core) {
            data[index] = 250;
            data[index + 1] = 250;
            data[index + 2] = 250;
            data[index + 3] = 255;
            continue;
          }
          const ny = y / h;
          const letter = alpha > 0.5 ? (1 - ny * 0.75) * (0.55 + 0.5 * noise(x / w * 5, ny * 4, t * 0.6)) + glow * 0.6 : 0;
          const v = Math.max(letter, glow * glow * 1.1);
          if (v > threshold) {
            const white = (glow > 0.45 && alpha < 0.5) || glow > 0.75;
            data[index] = white ? 236 : 74;
            data[index + 1] = white ? 253 : 222;
            data[index + 2] = white ? 245 : 128;
            data[index + 3] = alpha > 0.5 ? 255 : 200;
          } else if (alpha > 0.5) {
            data[index] = 14;
            data[index + 1] = 36;
            data[index + 2] = 24;
            data[index + 3] = 255;
          }
        }
      }
      offCtx.putImageData(image, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, 0, 0, w * pixel * dpr, h * pixel * dpr);
    };
    return { resize, frame };
  }, [word]);
  return <canvas ref={ref} role="img" aria-label={word} className={`block w-full ${className}`} />;
}
