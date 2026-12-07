import type { ReactNode } from 'react';
import { playActionClick } from '../../../../lib/sound';
import { ScrambleText } from './ScrambleText';

export function TactileButton({ href, children, variant = 'primary', download = false, scramble = false, className = '' }: {
  href: string;
  children: ReactNode;
  variant?: 'primary' | 'secondary';
  download?: boolean;
  scramble?: boolean;
  className?: string;
}) {
  return <a
    href={href}
    download={download || undefined}
    onClick={() => playActionClick()}
    className={`keycap keycap-${variant} ${className}`}
  >
    <span className="keycap-face">{scramble && typeof children === 'string' ? <ScrambleText text={children} /> : children}</span>
  </a>;
}
