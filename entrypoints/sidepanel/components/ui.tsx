import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Check, X } from 'lucide-react';

export function IconButton({ label, children, className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; children: ReactNode }) {
  return <button type="button" className={`icon-button ${className}`} aria-label={label} title={label} {...props}>{children}</button>;
}

export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'keep' | 'cut' | 'unsure' | 'warn' | 'live' | 'muted' | 'new'; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function Avatar({ handle, name, src, size = 36 }: { handle: string; name: string; src?: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  const initials = name.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase() || handle.slice(0, 2).toUpperCase();
  const tone = [...handle].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 5;
  return <span className={`avatar avatar-tone-${tone}`} style={{ width: size, height: size, fontSize: size * .34 }}>
    {src && !failed ? <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)} /> : <span>{initials}</span>}
  </span>;
}

export function Switch({ checked, onChange, label, disabled = false }: { checked: boolean; onChange: () => void; label: string; disabled?: boolean }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} className={`switch ${checked ? 'is-on' : ''}`} onClick={onChange} disabled={disabled}><span /></button>;
}

export function ProgressBar({ value, label, tone = 'keep' }: { value: number; label: string; tone?: 'keep' | 'cut' }) {
  const normalized = Math.max(0, Math.min(100, value));
  return <div className={`progress-track progress-${tone}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(normalized)}><span style={{ width: `${normalized}%` }} /></div>;
}

export function Segmented({ children, className = '', label, role = 'group' }: { children: ReactNode; className?: string; label?: string; role?: 'group' | 'tablist' }) {
  return <div className={`seg ${className}`} role={role} aria-label={label}>{children}</div>;
}

export function SegButton({ active, onClick, children, tone = 'plain', label, disabled = false }: { active?: boolean; onClick: () => void; children: ReactNode; tone?: 'keep' | 'cut' | 'plain'; label?: string; disabled?: boolean }) {
  const activeClass = tone === 'cut' ? 'is-on cut' : tone === 'keep' ? 'is-on keep' : 'is-on';
  return <button type="button" aria-label={label} aria-pressed={Boolean(active)} disabled={disabled} onClick={onClick} className={`seg-button ${active ? activeClass : ''}`}>{children}</button>;
}

export function Sheet({ title, description, onClose, children, footer }: { title: string; description?: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const titleId = useId();
  const descriptionId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const root = panel.current;
    root?.querySelector<HTMLElement>('button, input, textarea, select, [tabindex="0"]')?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); closeRef.current(); }
      if (event.key !== 'Tab' || !root) return;
      const focusable = [...root.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex="0"]')];
      const first = focusable[0];
      const last = focusable.at(-1);
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', keydown);
    return () => { document.removeEventListener('keydown', keydown); previous?.focus(); };
  }, []);
  return <div className="sheet-layer" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div ref={panel} className="sheet-card" role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined}>
      <div className="sheet-handle" aria-hidden="true" />
      <div className="sheet-heading">
        <div><h2 id={titleId}>{title}</h2>{description && <p id={descriptionId}>{description}</p>}</div>
        <IconButton label="Close" onClick={onClose}><X size={16} /></IconButton>
      </div>
      <div className="sheet-body">{children}</div>
      {footer && <div className="sheet-footer">{footer}</div>}
    </div>
  </div>;
}

export function EmptyGlyph() {
  return <div className="empty-glyph" aria-hidden="true"><span /><Check size={16} /></div>;
}

export function formatCompact(value: number): string {
  return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: value >= 10000 ? 1 : 0 }).format(value);
}

export function formatCountdown(milliseconds: number): string {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  return hours > 0
    ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
    : `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}
