import { useEffect, useState } from 'react';
import { playActionClick } from '../../../../lib/sound';
import { GITHUB_URL, VERSION } from '../../site-content';
import { BonsaiMark } from './marks';
import { ScrambleText } from './ScrambleText';

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return <header className="pointer-events-none fixed inset-x-0 top-0 z-30 px-4">
    <div className={`pointer-events-auto mx-auto flex w-full items-center justify-between border transition-all duration-300 ease-out ${scrolled ? 'mt-4 max-w-3xl rounded-full border-white/10 bg-[#0A0A0C]/80 px-5 py-2.5 backdrop-blur-md' : 'mt-0 max-w-7xl rounded-none border-transparent bg-transparent px-8 py-5'}`}>
      <a href="/" className="flex items-center gap-2.5 tight" aria-label="Bonsai home"><BonsaiMark className="h-[26px] w-[26px] shrink-0" /><span className="text-lg font-semibold">bonsai</span></a>
      <nav className="flex items-center gap-5 text-sm text-muted-foreground" aria-label="Main">
        <a href="/#how" className="hidden hover:text-foreground sm:inline"><ScrambleText text="how it works" /></a>
        <a href="/#safety" className="hidden hover:text-foreground sm:inline"><ScrambleText text="safety" /></a>
        <a href="/studio" className="hidden hover:text-foreground sm:inline"><ScrambleText text="studio" /></a>
        <a href={GITHUB_URL} className="hidden hover:text-foreground sm:inline" target="_blank" rel="noreferrer"><ScrambleText text="github" /></a>
        <a href="/download?source=nav" onClick={() => playActionClick()} className="keycap keycap-nav"><span className="keycap-face"><ScrambleText text="get bonsai free" /></span></a>
      </nav>
    </div>
    <span className="sr-only">Bonsai version {VERSION}</span>
  </header>;
}
