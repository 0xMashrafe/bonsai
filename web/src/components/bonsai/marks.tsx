export function BonsaiMark({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden>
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

export function XMark({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-label="X">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function Verified({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 22 22" className={`${className} text-x-blue`} aria-label="verified">
      <path fill="currentColor" d="M20.4 11c0-1.4-.8-2.6-2-3.2.4-1.3.2-2.8-.8-3.8s-2.4-1.3-3.8-.9C13.2 1.9 12 1.1 11 1.1S8.8 1.9 8.2 3.1c-1.3-.4-2.8-.1-3.8.9s-1.2 2.5-.8 3.8C2.4 8.4 1.6 9.6 1.6 11s.8 2.6 2 3.2c-.4 1.3-.1 2.8.8 3.8 1 1 2.5 1.2 3.8.8.6 1.2 1.8 2 3.2 2s2.6-.8 3.2-2c1.3.4 2.8.2 3.8-.8s1.2-2.5.8-3.8c1.2-.6 2-1.8 2-3.2z" />
      <path fill="#000" d="M9.6 14.9 6.4 11.7l1.3-1.3 1.9 1.9 4.7-5 1.3 1.2z" />
    </svg>
  );
}

export function BrandIcon({ name, className = 'h-[1em] w-[1em]' }: { name: string; className?: string }) {
  const common = { viewBox: '0 0 24 24', className, 'aria-hidden': true } as const;
  switch (name) {
    case 'ChatGPT':
      return <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.7">{[0, 60, 120, 180, 240, 300].map(a => <rect key={a} x="9.2" y="3" width="5.6" height="11" rx="2.8" transform={`rotate(${a} 12 12)`} />)}</svg>;
    case 'Claude':
      return <svg {...common} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">{[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a, i) => <line key={a} x1="12" y1="12" x2="12" y2={i % 2 ? 4.5 : 2.5} transform={`rotate(${a} 12 12)`} />)}</svg>;
    case 'Gemini':
      return <svg {...common} fill="currentColor"><path d="M12 1.5C12.6 7.2 16.8 11.4 22.5 12c-5.7.6-9.9 4.8-10.5 10.5C11.4 16.8 7.2 12.6 1.5 12 7.2 11.4 11.4 7.2 12 1.5z" /></svg>;
    case 'Grok':
      return <svg {...common} fill="currentColor"><path d="M4 20.5 17.6 3.5h2.6L6.6 20.5zM9.6 9.2 4.4 3.5h3.2l3.4 3.8zM14.4 14.6l1.5-1.8 4 4.4c.5.6.6 2.4.6 3.3z" /></svg>;
    case 'DeepSeek':
      return <svg {...common} fill="currentColor"><path d="M22.4 6.6c-.3-.1-.4.1-.6.3l-.2.2c-.6.6-1.3 1-2.2 1-1.3 0-2.4-.4-3.4.6-.2-1.2-.9-1.9-1.9-2.4-.5-.2-1-.5-1.4-1-.2-.3-.3-.7-.5-1 0-.2-.2-.4-.4-.4-.2 0-.3.2-.4.4-.5.9-.7 1.9-.7 2.9.1 2.3 1 4.1 2.9 5.4.2.1.3.3.2.5-.1.5-.3.9-.4 1.3 0 .3-.2.4-.5.3a7.5 7.5 0 0 1-2.4-1.6c-1.2-1.1-2.2-2.4-3.6-3.4l-1-.6c-1.4-1.4.2-2.5.5-2.7.4-.1.1-.6-1.1-.6-1.2 0-2.3.4-3.7 1a4.5 4.5 0 0 0-3.4.1C-.6 8.9-.1 15.5 3.9 19c2.2 1.9 4.8 2.9 7.8 2.7 1.8-.1 3.8-.4 6.1-2.3.6.3 1.2.4 2.2.5.8.1 1.5 0 2.1-.2.9-.2.8-1 .5-1.2-2.6-1.2-2-.7-2.5-1.1 1.3-1.6 3.3-3.2 4-8.4.1-.4 0-.7 0-1 0-.2.1-.3.3-.3.6-.1 1.1-.2 1.6-.5 1.5-.8 2.1-2.2 2.2-3.8 0-.3 0-.5-.3-.6zM11.6 19.4c-2.2-1.8-3.3-2.4-3.8-2.3-.4 0-.3.5-.2.8l.3.6c.1.2.2.4 0 .5-.5.3-1.3-.1-1.3-.1-2.9-1.7-5.3-4-5.3-7.5 0-.3.1-.4.3-.5 1-.2 2-.1 2.8.5 2.4 2.1 3.4 4.5 5.4 6.6 1.3 1.4 2.6 2.1 3.8 2.6-.6.1-1.3.1-1.9-.2z" /></svg>;
    case 'X':
      return <XMark className={className} />;
    default:
      return null;
  }
}

export function AiPill({ name }: { name: string }) {
  return (
    <span className="ml-1 inline-flex translate-y-[-1px] items-center gap-1.5 rounded-full border border-border bg-obsidian px-2.5 py-0.5 align-middle text-[0.85em] font-medium text-foreground">
      <BrandIcon name={name} className="h-[0.95em] w-[0.95em] text-foreground/80" />
      {name}
    </span>
  );
}

export function GithubMark({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.605-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.5 11.5 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222 0 1.606-.014 2.898-.014 3.293 0 .322.216.694.825.576C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}
