import { useEffect, useRef, useState } from 'react';

const BAYER = [
  [0, 32, 8, 40, 2, 34, 10, 42], [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38], [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41], [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37], [63, 31, 55, 23, 61, 29, 53, 21],
];

type Mode = 'down' | 'up' | 'edges' | 'horizon';

/** 1-bit ordered dither field. `mode` shapes the density gradient. */
export function Dither({ mode = 'down', color = '#4ADE80', pixel = 3, className = '', intensity = 1 }: { mode?: Mode; color?: string; pixel?: number; className?: string; intensity?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let visible = false;
    let lastW = 0;
    let lastH = 0;
    const draw = () => {
      if (!visible) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      if (!cw || !ch || (cw === lastW && ch === lastH)) return;
      lastW = cw;
      lastH = ch;
      const w = Math.max(1, Math.ceil(cw / pixel));
      const h = Math.max(1, Math.ceil(ch / pixel));
      canvas.width = w;
      canvas.height = h;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color;
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const ny = y / h;
          const nx = x / w;
          let v = 0;
          if (mode === 'down') v = ny;
          else if (mode === 'up') v = 1 - ny;
          else if (mode === 'edges') v = 1 - Math.min(x, w - x, y, h - y) / 14;
          else v = Math.pow(ny, 1.6) + 0.12 * Math.sin(nx * 9) * ny;
          v = Math.min(1, Math.max(0, v * intensity));
          if (v * 64 > BAYER[y % 8]![x % 8]! + 0.5) ctx.fillRect(x, y, 1, 1);
        }
      }
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible) draw();
    }, { rootMargin: '200px 0px' });
    io.observe(canvas);
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => { io.disconnect(); ro.disconnect(); };
  }, [mode, color, pixel, intensity]);
  return <canvas ref={ref} aria-hidden className={`block h-full w-full [image-rendering:pixelated] ${className}`} />;
}

/** Thin pixel strip used between sections. */
export function DitherStrip({ flip = false }: { flip?: boolean }) {
  return <div className="h-10 w-full opacity-70" aria-hidden><Dither mode={flip ? 'up' : 'down'} color="#FAFAFA" pixel={4} intensity={0.55} /></div>;
}

// Glyph ramp, lightest to densest.
const RAMP = [' ', '.', ':', '-', '=', '+', '*', '#', '%', '@'];
const COLD = 0.04;
const RING_S = 2.2;
const REACH = 60;
const TRAIL = 1.2;
const PULL = 40;

const hash = (k: number, deal: number) => {
  let value = (k * 374761393 + deal * 668265263) | 0;
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
};

/**
 * Giant word drawn as ASCII.
 * Motion adapted from Bencho's "ASCII wake" block by Lorenzo Cabra (MIT).
 * Copyright (c) Lorenzo Cabra. https://bencho.dev/licence
 */
export function ASCIIWake({ word, className = '' }: { word: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [motion, setMotion] = useState(false);
  const [grabbing, setGrabbing] = useState(false);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let mask = new Float32Array(0);
    let heat = new Float32Array(0);
    let cols = 0;
    let rows = 0;
    let cell = 10;
    let W = 0;
    let H = 0;
    let raf = 0;
    let last = 0;
    let phase = 0;
    let visible = false;
    let built = false;
    let dirty = false;
    let pointer: { x: number; y: number } | null = null;
    let previous: { x: number; y: number } | null = null;
    let pulling = false;
    let rings: { x: number; y: number; t: number }[] = [];
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    const build = (force = false) => {
      if (!visible) {
        dirty = true;
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const nextW = canvas.clientWidth;
      const nextH = canvas.clientHeight;
      if (!nextW || !nextH) return;
      if (!force && built && nextW === W && nextH === H) return;
      W = nextW;
      H = nextH;
      cell = Math.max(7, Math.round(W / 140));
      cols = Math.floor(W / cell);
      rows = Math.floor(H / cell);
      if (!cols || !rows) return;
      const off = document.createElement('canvas');
      off.width = cols;
      off.height = rows;
      const o = off.getContext('2d');
      if (!o) return;
      o.fillStyle = '#fff';
      o.textAlign = 'center';
      o.textBaseline = 'middle';
      o.font = `800 ${rows * 1.15}px "Inter Tight Variable", sans-serif`;
      const measured = o.measureText(word).width;
      if (measured > cols * 0.96) o.font = `800 ${(rows * 1.15 * cols * 0.96) / measured}px "Inter Tight Variable", sans-serif`;
      o.fillText(word, cols / 2, rows / 2 + rows * 0.04);
      const data = o.getImageData(0, 0, cols, rows).data;
      const total = cols * rows;
      mask = new Float32Array(total);
      heat = new Float32Array(total);
      for (let i = 0; i < total; i += 1) mask[i] = (data[i * 4 + 3] ?? 0) / 255;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      built = true;
      dirty = false;
      render(performance.now());
    };

    const stamp = (px: number, py: number, radius: number) => {
      const r = radius / cell;
      const cx = px / cell;
      const cy = py / cell;
      for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(rows - 1, Math.ceil(cy + r)); y += 1) {
        for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(cols - 1, Math.ceil(cx + r)); x += 1) {
          const q = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r;
          if (q >= 1) continue;
          const f = (1 - q * q) * (1 - q * q);
          const k = y * cols + x;
          if (f > heat[k]!) heat[k] = f;
        }
      }
    };

    const render = (t: number): boolean => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return false;
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
      last = t;
      const sec = t / 1000;
      const hasInput = pointer !== null || pulling || rings.length > 0;
      if (hasInput || dt > 0) phase += dt;
      const keep = Math.exp((-dt * 3) / TRAIL);
      let hasHeat = false;
      for (let i = 0; i < heat.length; i += 1) {
        const h = heat[i]! * keep;
        if (h < COLD * 0.25) {
          heat[i] = 0;
        } else {
          heat[i] = h;
          hasHeat = true;
        }
      }
      if (pointer) {
        stamp(pointer.x, pointer.y, REACH * (pulling ? 0.95 : 0.6));
        hasHeat = true;
      }
      rings = rings.filter(ring => sec - ring.t < RING_S);
      const deal = Math.floor(sec / 0.07);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.font = `${cell * 1.05}px "JetBrains Mono Variable", monospace`;
      ctx.textBaseline = 'top';
      const top = RAMP.length - 1;
      const maxRadius = Math.hypot(W, H) * 0.6;
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          const k = y * cols + x;
          const alpha = mask[k]!;
          if (alpha < 0.05) continue;
          let px = x * cell;
          let py = y * cell;
          const wave = 0.5 + 0.5 * Math.sin(x * 0.18 - phase * 1.1 + Math.sin(y * 0.12 + phase * 0.4) * 1.5);
          let h = heat[k]!;
          for (const ring of rings) {
            const age = (sec - ring.t) / RING_S;
            const radius = age * maxRadius;
            const dd = Math.hypot(px - ring.x, py - ring.y) - radius;
            h = Math.max(h, Math.exp(-(dd * dd) / (2 * 18 * 18)) * (1 - age));
          }
          let level = alpha * (0.4 + 0.35 * wave) - (BAYER[y % 8]![x % 8]! / 64) * 0.2;
          if (h > COLD) {
            level += h * 0.9;
            level += (hash(k, deal) - 0.5) * 0.18 * h;
            if (pointer) {
              const dx = pointer.x - px;
              const dy = pointer.y - py;
              const distance = Math.hypot(dx, dy);
              if (distance > 0.001) {
                const pull = pulling ? PULL * 1.9 : PULL;
                const scale = Math.min(pull * h, distance * 0.9) / distance;
                px += dx * scale;
                py += dy * scale;
              }
            }
          }
          const index = Math.max(1, Math.min(top, Math.round(Math.min(1, level) * top)));
          const glow = Math.min(1, h);
          const r = Math.round(250 + (74 - 250) * glow);
          const g = Math.round(250 + (222 - 250) * glow);
          const b = Math.round(250 + (128 - 250) * glow);
          ctx.fillStyle = `rgba(${r},${g},${b},${Math.min(1, 0.4 + 0.5 * alpha * wave + h)})`;
          ctx.fillText(RAMP[index]!, px, py);
        }
      }
      return visible && !reduce && !document.hidden;
    };

    const loop = (t: number) => {
      if (!visible || document.hidden) {
        raf = 0;
        last = 0;
        return;
      }
      const interactive = pointer !== null || pulling || rings.length > 0 || heat.some(v => v > 0);
      if (!interactive && last && t - last < 33) {
        raf = requestAnimationFrame(loop);
        return;
      }
      if (render(t)) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = 0;
        last = 0;
      }
    };
    const kick = () => {
      if (!reduce && visible && !document.hidden && !raf) {
        last = 0;
        raf = requestAnimationFrame(loop);
      }
    };

    const position = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };
    const ring = (at: { x: number; y: number }) => { rings.push({ ...at, t: performance.now() / 1000 }); };
    const trail = (from: { x: number; y: number }, to: { x: number; y: number }, radius: number) => {
      const distance = Math.hypot(to.x - from.x, to.y - from.y);
      const steps = Math.max(1, Math.ceil(distance / (radius / 3)));
      for (let i = 1; i <= steps; i += 1) stamp(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps, radius);
    };
    // Hover keeps the passive wake that mouse users already had.
    const move = (event: PointerEvent) => {
      const point = position(event);
      trail(previous ?? point, point, REACH * (pulling ? 0.95 : 0.6));
      previous = point;
      pointer = point;
      kick();
    };
    // Press starts a pull that survives leaving the canvas, because the pointer is captured.
    const down = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      event.preventDefault();
      pulling = true;
      setGrabbing(true);
      try { canvas.setPointerCapture(event.pointerId); } catch { /* the pointer is already gone */ }
      const point = position(event);
      previous = point;
      pointer = point;
      ring(point);
      kick();
    };
    // Release drops the pull and pushes one wave, so the wake springs back instead of sticking.
    const up = (event: PointerEvent) => {
      if (!pulling) return;
      pulling = false;
      setGrabbing(false);
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      ring(position(event));
      previous = null;
      pointer = null;
      kick();
    };
    const cancel = () => {
      pulling = false;
      setGrabbing(false);
      previous = null;
      pointer = null;
      kick();
    };
    const leave = () => {
      if (pulling) return;
      previous = null;
      pointer = null;
      kick();
    };
    if (!reduce) {
      setMotion(true);
      canvas.addEventListener('pointermove', move);
      canvas.addEventListener('pointerdown', down);
      canvas.addEventListener('pointerup', up);
      canvas.addEventListener('pointercancel', cancel);
      canvas.addEventListener('pointerleave', leave);
    }
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
        last = 0;
      } else if (visible) {
        kick();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    let active = true;
    document.fonts?.ready.then(() => {
      if (!active) return;
      if (visible) build(true);
      else dirty = true;
    });
    const io = new IntersectionObserver(
      ([entry]) => {
        const next = Boolean(entry?.isIntersecting);
        if (next === visible) return;
        visible = next;
        if (!visible) {
          cancelAnimationFrame(raf);
          raf = 0;
          last = 0;
          return;
        }
        if (!built || dirty) build(dirty);
        kick();
      },
      { rootMargin: '200px 0px' },
    );
    io.observe(canvas);
    const ro = new ResizeObserver(() => build());
    ro.observe(canvas);
    return () => {
      active = false;
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', cancel);
      canvas.removeEventListener('pointerleave', leave);
    };
  }, [word]);
  const cursor = motion ? (grabbing ? 'cursor-grabbing' : 'cursor-grab') : '';
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={word}
      data-testid="ascii-wake"
      draggable={false}
      className={`block w-full touch-none select-none ${cursor} ${className}`}
    />
  );
}
