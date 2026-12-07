import { useEffect, useRef, useState } from 'react';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+/';

export function ScrambleText({ text, className = '' }: { text: string; className?: string }) {
  const [display, setDisplay] = useState(text);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setDisplay(text);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [text]);

  const start = () => {
    if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (timer.current) clearInterval(timer.current);
    const steps = 14;
    let step = 0;
    timer.current = setInterval(() => {
      step += 1;
      const resolved = Math.floor(text.length * step / steps);
      setDisplay([...text].map((char, index) => {
        if (char === ' ') return ' ';
        if (index < resolved) return char;
        return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }).join(''));
      if (step >= steps) {
        if (timer.current) clearInterval(timer.current);
        timer.current = null;
        setDisplay(text);
      }
    }, 20);
  };

  return <span className={`scramble-text ${className}`} style={{ width: `${text.length}ch` }} onPointerEnter={start}>
    <span aria-hidden>{display}</span>
    <span className="sr-only">{text}</span>
  </span>;
}
