/** Dual-layer gradient headline text with a GPU-composited opacity crossfade and transparent backdrop. */
export function TideText({ children, className = '' }: { children: string; className?: string }) {
  return (
    <span className={`text-tide ${className}`}>
      <span className="text-tide-base">{children}</span>
      <span aria-hidden="true" className="text-tide-sheen">{children}</span>
    </span>
  );
}
