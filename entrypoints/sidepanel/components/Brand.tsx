import type { SVGProps } from 'react';

/** Pixel bonsai, matching the extension icons and website favicon. */
export function BonsaiMark({ size = 22, ...props }: SVGProps<SVGSVGElement> & { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" {...props}>
      <rect width="16" height="16" rx="3" fill="#0A0A0C" />
      <g fill="#4ADE80">
        <rect x="5" y="2" width="6" height="2" />
        <rect x="3" y="4" width="10" height="2" />
        <rect x="2" y="6" width="5" height="2" />
        <rect x="9" y="6" width="5" height="2" />
      </g>
      <g fill="#FAFAFA">
        <rect x="7" y="6" width="2" height="5" />
        <rect x="6" y="9" width="1" height="1" />
        <rect x="4" y="11" width="8" height="1" />
        <rect x="5" y="12" width="6" height="2" />
      </g>
    </svg>
  );
}

export function Wordmark({ compact = false }: { compact?: boolean }) {
  return <span className="wordmark"><BonsaiMark size={compact ? 22 : 26} /><span>bonsai<span className="wordmark-dot">.</span></span></span>;
}
