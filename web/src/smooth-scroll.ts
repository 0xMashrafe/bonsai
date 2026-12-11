import type Lenis from 'lenis';

let instance: Lenis | null = null;
let frame = 0;

export function startSmoothScroll(): () => void {
  if (typeof window === 'undefined') return () => undefined;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return () => undefined;
  if (window.matchMedia?.('(pointer: coarse)').matches) return () => undefined;

  let destroyed = false;
  let started = false;
  let idleTimer = 0;
  let idleCallback = 0;
  let onClick: ((event: MouseEvent) => void) | null = null;

  const init = () => {
    if (destroyed || started) return;
    started = true;
    window.removeEventListener('wheel', init);
    window.removeEventListener('load', scheduleIdle);
    window.clearTimeout(idleTimer);
    if (idleCallback && 'cancelIdleCallback' in window) {
      window.cancelIdleCallback(idleCallback);
      idleCallback = 0;
    }

    void import('lenis').then(({ default: LenisClass }) => {
      if (destroyed) return;
      instance = new LenisClass({ duration: 1.05, smoothWheel: true, touchMultiplier: 1.15 });
      document.documentElement.classList.add('lenis-active');

      const loop = (time: number) => {
        instance?.raf(time);
        frame = window.requestAnimationFrame(loop);
      };
      frame = window.requestAnimationFrame(loop);

      onClick = (event: MouseEvent) => {
        const target = event.target as HTMLElement | null;
        const anchor = target?.closest<HTMLAnchorElement>('a[href^="#"]');
        if (!anchor) return;
        const id = anchor.getAttribute('href');
        if (!id || id === '#') return;
        const section = document.querySelector<HTMLElement>(id);
        if (!section) return;
        event.preventDefault();
        instance?.scrollTo(section, { offset: -72, duration: 1.1 });
        window.history.replaceState(null, '', id);
      };
      document.addEventListener('click', onClick);
    });
  };

  const scheduleIdle = () => {
    if (destroyed || started) return;
    idleTimer = window.setTimeout(() => {
      if (destroyed || started) return;
      if ('requestIdleCallback' in window) {
        idleCallback = window.requestIdleCallback(() => init(), { timeout: 1000 });
      } else {
        init();
      }
    }, 1200);
  };

  window.addEventListener('wheel', init, { once: true, passive: true });
  if (document.readyState === 'complete') scheduleIdle();
  else window.addEventListener('load', scheduleIdle, { once: true });

  return () => {
    destroyed = true;
    window.removeEventListener('wheel', init);
    window.removeEventListener('load', scheduleIdle);
    window.clearTimeout(idleTimer);
    if (idleCallback && 'cancelIdleCallback' in window) {
      window.cancelIdleCallback(idleCallback);
    }
    if (frame) window.cancelAnimationFrame(frame);
    if (onClick) document.removeEventListener('click', onClick);
    instance?.destroy();
    instance = null;
    document.documentElement.classList.remove('lenis-active');
  };
}
