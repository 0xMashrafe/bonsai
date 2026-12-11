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

interface AnimRunner {
  resize: () => boolean;
  frame: (t: number) => void;
}

function useAnim(ref: React.RefObject<HTMLCanvasElement | null>, setup: (c: HTMLCanvasElement) => AnimRunner | null, deps: unknown[]) {
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const runner = setup(canvas);
    if (!runner) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last = 0;
    let visible = false;
    let initialized = false;
    let dirty = false;

    const loop = (t: number) => {
      if (!visible) {
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(loop);
      if (t - last < 1000 / 16) return;
      last = t;
      runner.frame(t / 1000);
    };

    const activate = () => {
      if (!visible) return;
      if (!initialized || dirty) {
        const resized = runner.resize();
        if (!initialized || resized) runner.frame(performance.now() / 1000);
        initialized = true;
        dirty = false;
      }
      if (!reduce && !raf) raf = requestAnimationFrame(loop);
    };

    const onResize = () => {
      if (!visible) {
        dirty = true;
        return;
      }
      if (runner.resize()) {
        initialized = true;
        runner.frame(performance.now() / 1000);
      }
    };

    const ro = new ResizeObserver(onResize);
    ro.observe(canvas);
    const io = new IntersectionObserver(
      ([entry]) => {
        const next = Boolean(entry?.isIntersecting);
        if (next === visible) return;
        visible = next;
        if (!visible) {
          cancelAnimationFrame(raf);
          raf = 0;
          return;
        }
        activate();
      },
      { rootMargin: '200px 0px' },
    );
    io.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

type Shape = 'halo' | 'mist' | 'horizon';

/** Slow noise, quantized through a 4x4 Bayer matrix, with sparse drifting characters. */
export function LivingDitherField({ shape = 'mist', color = '#4ADE80', pixel = 3, intensity = 1, ascii = true, className = '' }: { shape?: Shape; color?: string; pixel?: number; intensity?: number; ascii?: boolean; className?: string }) {
  const dotRef = useRef<HTMLCanvasElement>(null);
  const asciiRef = useRef<HTMLCanvasElement>(null);

  useAnim(dotRef, canvas => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const asciiCtx = ascii ? asciiRef.current?.getContext('2d') ?? null : null;
    const [r, g, b] = hexRgb(color);
    let w = 0;
    let h = 0;
    let W = 0;
    let H = 0;
    let dotImage: ImageData | null = null;
    let mask = new Float32Array(0);
    let anchors: { x: number; y: number }[] = [];

    const resize = () => {
      const nextW = canvas.clientWidth;
      const nextH = canvas.clientHeight;
      if (!nextW || !nextH || (nextW === W && nextH === H && dotImage)) return false;
      W = nextW;
      H = nextH;
      w = Math.max(1, Math.ceil(W / pixel));
      h = Math.max(1, Math.ceil(H / pixel));
      canvas.width = w;
      canvas.height = h;
      dotImage = ctx.createImageData(w, h);
      mask = new Float32Array(w * h);

      for (let y = 0; y < h; y += 1) {
        const ny = y / h;
        const hy = (ny - 0.5) * 2;
        const hy2 = hy * hy;
        const my = Math.min(ny, 1 - ny);
        for (let x = 0; x < w; x += 1) {
          const nx = x / w;
          let base: number;
          if (shape === 'halo') {
            const hx = (nx - 0.5) * 2;
            const r2 = hx * hx + hy2;
            const rho = Math.sqrt(r2);
            // Smooth elliptical falloff that zeroes the 4 outer corners cleanly while
            // keeping soft green mist outside the midpoints of all 4 sides.
            const radial = Math.max(0, Math.min(1, (1.35 - rho) / 0.48));
            if (radial <= 0) {
              mask[y * w + x] = 0;
              continue;
            }
            const c2 = r2 > 1e-8 ? (hx * hx - hy2) / r2 : 1;
            const c4 = 2 * c2 * c2 - 1;
            const breath = 1 + 0.09 * c2 + 0.05 * c4;
            const vert = Math.max(0, -c2);
            const gx = Math.max(1e-4, Math.min(nx, 1 - nx) / (0.06 * breath));
            const gy = Math.max(1e-4, my / ((0.105 - 0.028 * vert) * breath));
            const shell = Math.min(1, Math.pow(1 / (gx * gx * gx) + 1 / (gy * gy * gy), -1 / 3));
            const topFeather = my < 0.024 ? Math.max(0, (my - 0.004) / 0.02) : 1;
            base = Math.pow(shell, 2.2 - 0.45 * vert) * Math.pow(radial, 1.3) * (0.8 + 0.2 * vert) * topFeather;
          } else if (shape === 'horizon') {
            base = Math.pow(ny, 1.5);
          } else {
            base = Math.pow(ny, 1.3) * Math.min(1, Math.min(nx, 1 - nx) * 6);
          }
          mask[y * w + x] = base * intensity;
        }
      }

      if (ascii && asciiRef.current) {
        asciiRef.current.width = W;
        asciiRef.current.height = H;
        anchors = [];
        const cell = 14;
        for (let y = 0; y < H; y += cell) {
          for (let x = 0; x < W; x += cell) {
            const seed = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
            if (seed - Math.floor(seed) <= 0.07) anchors.push({ x, y });
          }
        }
      }
      return true;
    };

    const modulate = (base: number, nx: number, ny: number, t: number) => {
      const n = noise(nx * 3, ny * 3, t);
      const gain = shape === 'halo' ? 0.4 + 0.7 * n : shape === 'horizon' ? 0.5 + 0.7 * n : 0.35 + 0.8 * n;
      return Math.min(1, Math.max(0, base * gain));
    };

    const frame = (t: number) => {
      if (!dotImage) return;
      const data = dotImage.data;
      data.fill(0);
      for (let y = 0; y < h; y += 1) {
        const ny = y / h;
        const bRow = B4[y % 4]!;
        const rowOffset = y * w;
        for (let x = 0; x < w; x += 1) {
          const base = mask[rowOffset + x]!;
          if (base <= 0.014) continue;
          const v = modulate(base, x / w, ny, t);
          const threshold = (bRow[x % 4]! + 0.5) / 16;
          const index = (rowOffset + x) * 4;
          if (v > threshold) {
            data[index] = r;
            data[index + 1] = g;
            data[index + 2] = b;
            data[index + 3] = v > threshold + 0.35 ? 255 : 150;
          } else if (v > threshold * 0.5) {
            data[index] = 24;
            data[index + 1] = 28;
            data[index + 2] = 26;
            data[index + 3] = Math.round(255 * Math.min(1, v * 4));
          }
        }
      }
      ctx.putImageData(dotImage, 0, 0);

      if (!asciiCtx || !anchors.length) return;
      asciiCtx.clearRect(0, 0, W, H);
      asciiCtx.font = '11px "JetBrains Mono Variable", monospace';
      for (let i = 0; i < anchors.length; i += 1) {
        const anchor = anchors[i]!;
        const drift = anchor.x + Math.sin(t * 0.3 + anchor.y * 0.02) * 10;
        const nx = drift / W;
        const ny = anchor.y / H;
        const mx = Math.max(0, Math.min(w - 1, Math.floor(nx * w)));
        const my = Math.max(0, Math.min(h - 1, Math.floor(ny * h)));
        const base = mask[my * w + mx]!;
        if (base < 0.08) continue;
        const v = modulate(base, nx, ny, t);
        if (v < 0.12) continue;
        asciiCtx.fillStyle = `rgba(${r},${g},${b},${0.25 + v * 0.5})`;
        asciiCtx.fillText(MIST.charAt(Math.min(MIST.length - 1, Math.floor(v * MIST.length))), drift, anchor.y);
      }
    };

    return { resize, frame };
  }, [shape, color, pixel, intensity, ascii]);

  if (!ascii) {
    return <canvas ref={dotRef} aria-hidden className={`block h-full w-full [image-rendering:pixelated] ${className}`} />;
  }
  return (
    <div className={`relative h-full w-full ${className}`} aria-hidden>
      <canvas ref={dotRef} className="block h-full w-full [image-rendering:pixelated]" />
      <canvas ref={asciiRef} className="pointer-events-none absolute inset-0 block h-full w-full" />
    </div>
  );
}

/** Huge dithered wordmark, cropped at the bottom, with a pulsing orb over the dot of the i. */
export function DitherWordmark({ word = 'bonsai', className = '' }: { word?: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useAnim(ref, canvas => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const pixel = 4;
    let w = 0;
    let h = 0;
    let W = 0;
    let H = 0;
    let image: ImageData | null = null;
    let mask = new Float32Array(0);
    let orb = { x: 0, y: 0, r: 1 };

    const resize = () => {
      const nextW = canvas.clientWidth;
      const nextH = canvas.clientHeight;
      if (!nextW || !nextH || (nextW === W && nextH === H && image)) return false;
      W = nextW;
      H = nextH;
      w = Math.max(1, Math.ceil(W / pixel));
      h = Math.max(1, Math.ceil(H / pixel));
      canvas.width = w;
      canvas.height = h;
      image = ctx.createImageData(w, h);

      const measure = document.createElement('canvas');
      measure.width = w;
      measure.height = h;
      const m = measure.getContext('2d');
      if (!m) return false;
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
      return true;
    };

    const frame = (t: number) => {
      if (!image) return;
      const data = image.data;
      data.fill(0);
      const pulse = 1 + 0.12 * Math.sin(t * 1.6);
      const coreR = orb.r * pulse;
      const glowR = orb.r * 5.5 * pulse;
      const invGlowR = glowR > 0 ? 1 / glowR : 0;

      for (let y = 0; y < h; y += 1) {
        const ny = y / h;
        const dy = y - orb.y;
        const inOrbY = Math.abs(dy) <= glowR;
        const bRow = B4[y % 4]!;
        const rowOffset = y * w;
        for (let x = 0; x < w; x += 1) {
          const alpha = mask[rowOffset + x] ?? 0;
          const dx = x - orb.x;
          const nearOrb = inOrbY && Math.abs(dx) <= glowR;
          if (alpha <= 0.5 && !nearOrb) continue;

          let glow = 0;
          if (nearOrb) {
            const distance = Math.hypot(dx, dy);
            if (distance < coreR) {
              const index = (rowOffset + x) * 4;
              data[index] = 250;
              data[index + 1] = 250;
              data[index + 2] = 250;
              data[index + 3] = 255;
              continue;
            }
            glow = Math.max(0, 1 - distance * invGlowR);
          }

          const index = (rowOffset + x) * 4;
          const threshold = (bRow[x % 4]! + 0.5) / 16;
          const letter = alpha > 0.5 ? (1 - ny * 0.75) * (0.55 + 0.5 * noise((x / w) * 5, ny * 4, t * 0.6)) + glow * 0.6 : 0;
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
      ctx.putImageData(image, 0, 0);
    };

    return { resize, frame };
  }, [word]);

  return <canvas ref={ref} role="img" aria-label={word} className={`block w-full [image-rendering:pixelated] ${className}`} />;
}
