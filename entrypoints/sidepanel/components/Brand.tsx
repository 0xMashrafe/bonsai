import type { SVGProps } from 'react';

export function BonsaiMark({ size = 28, ...props }: SVGProps<SVGSVGElement> & { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true" {...props}>
      <path d="M11 32.5h18M13.5 32.5l2-5h9l2 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 27.5c-.4-5.8.1-10.7 4.6-14.7M20.2 22.3c-3.4-1.7-5.5-4.2-6.1-7.5M22.3 16.8c4.3-.7 7.1-2.9 8.4-6.6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M14.1 15.2c-4.2 1.1-7.1-.4-8.1-4.2 4.1-1.1 7.1.2 8.1 4.2ZM25.2 13.1c-2.1-3.8-.9-7.1 2.9-8.8 2.3 3.6 1.2 6.8-2.9 8.8ZM28.5 11.1c2.7-2.4 5.8-2.1 8.1.8-2.7 2.5-5.7 2.2-8.1-.8Z" fill="currentColor" />
      <path d="M18.5 25.9c-2.5-2-5.2-2.3-7.9-.8 2.2 2.8 5 3.1 7.9.8Z" fill="currentColor" opacity=".62" />
    </svg>
  );
}

export function Wordmark({ compact = false }: { compact?: boolean }) {
  return <span className="wordmark"><BonsaiMark size={compact ? 25 : 29} /><span>bonsai<span className="wordmark-dot">.</span></span></span>;
}
