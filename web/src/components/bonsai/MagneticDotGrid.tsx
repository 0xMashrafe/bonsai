import { useEffect, useRef } from 'react';

const GAP = 26;
const RADIUS = 180;
const PULL = 7;

/** Full-page faint dot grid that brightens and leans toward the pointer. */
export function MagneticDotGrid() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(pointer: fine)').matches;
    const dpr = fine ? Math.min(2, window.devicePixelRatio || 1) : 1;
    let W = 0;
    let H = 0;
    let raf = 0;
    const target = { x: -9999, y: -9999 };
    const current = { x: -9999, y: -9999 };
    let active = 0;
    let intensity = 0;

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.beginPath();
      const lit: [number, number, number][] = [];
      for (let y = GAP / 2; y < H; y += GAP) {
        for (let x = GAP / 2; x < W; x += GAP) {
          const dx = current.x - x;
          const dy = current.y - y;
          const distance = Math.hypot(dx, dy);
          if (intensity > 0.002 && distance < RADIUS) { lit.push([x, y, distance]); continue; }
          ctx.moveTo(x + 1, y);
          ctx.arc(x, y, 1, 0, Math.PI * 2);
        }
      }
      ctx.fill();
      for (const [x, y, distance] of lit) {
        const force = (1 - distance / RADIUS) ** 2 * intensity;
        const move = Math.min(PULL * force, distance * 0.5);
        const px = distance > 0 ? x + ((current.x - x) / distance) * move : x;
        const py = distance > 0 ? y + ((current.y - y) / distance) * move : y;
        const glow = force * force;
        const r = 255 + (74 - 255) * glow;
        const g = 255 + (222 - 255) * glow;
        const b = 255 + (128 - 255) * glow;
        const alpha = 0.045 + (0.22 - 0.045) * force + (0.42 - 0.22) * glow;
        ctx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, 1 + 0.85 * force, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    const tick = () => {
      current.x += (target.x - current.x) * 0.16;
      current.y += (target.y - current.y) * 0.16;
      intensity += (active - intensity) * 0.08;
      draw();
      const moving = Math.abs(target.x - current.x) + Math.abs(target.y - current.y) > 0.3;
      if (moving || Math.abs(active - intensity) > 0.002) raf = requestAnimationFrame(tick);
      else { intensity = active; draw(); raf = 0; }
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    let idle = 0;
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
      if (active === 0 && intensity < 0.01) { current.x = event.clientX; current.y = event.clientY; }
      target.x = event.clientX;
      target.y = event.clientY;
      active = 1;
      window.clearTimeout(idle);
      idle = window.setTimeout(() => { active = 0; kick(); }, 1400);
      kick();
    };
    const leave = () => { active = 0; kick(); };
    const resize = () => {
      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      if (nextW === W && nextH === H) return;
      W = nextW;
      H = nextH;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      draw();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(document.documentElement);
    const interactive = !reduce && fine;
    if (interactive) {
      window.addEventListener('pointermove', move, { passive: true });
      document.documentElement.addEventListener('pointerleave', leave);
      window.addEventListener('blur', leave);
    }
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      window.clearTimeout(idle);
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
      window.removeEventListener('blur', leave);
    };
  }, []);
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-0 h-screen w-screen" />;
}
