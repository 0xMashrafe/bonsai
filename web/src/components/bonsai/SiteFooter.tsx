import { ArrowUp } from 'lucide-react';
import { GITHUB_URL, LICENSE_URL, RELEASES_URL, SITE_URL, VERSION } from '../../site-content';
import { DitherWordmark } from './living';
import { ScrambleText } from './ScrambleText';
import { TactileButton } from './TactileButton';
import { TideText } from './TideText';

const columns: [string, [string, string][]][] = [
  ['product', [['how it works', '/#how'], ['live demo', '/studio'], ['guides', '/guides'], ['download', '/download']]],
  ['safety', [['human rhythm', '/#safety'], ['practice mode', '/#safety'], ['auto pause', '/#safety']]],
  ['project', [['github', GITHUB_URL], ['releases', RELEASES_URL], ['FSL-1.1-MIT', LICENSE_URL]]],
  ['legal', [['terms', '/terms'], ['privacy', '/privacy']]],
];

export function SiteFooter() {
  return <footer id="download" data-reveal className="relative overflow-hidden border-t border-border px-5 pt-20">
    <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-[1.2fr_1fr]">
      <div>
        <p className="display text-4xl sm:text-5xl"><span className="block">a calmer feed.</span><TideText className="mt-[0.06em] block">one slow unfollow at a time.</TideText></p>
        <div className="mt-8 flex flex-wrap gap-3">
          <TactileButton href="/download?source=footer">download bonsai</TactileButton>
          <TactileButton href={GITHUB_URL} variant="secondary" scramble>view on github</TactileButton>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <span className="version-pill"><ScrambleText text={`v${VERSION}`} /></span>
          <a href={RELEASES_URL} target="_blank" rel="noreferrer" className="font-mono text-xs text-muted-foreground hover:text-keep"><ScrambleText text="all releases" /></a>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 md:grid-cols-2">
        {columns.map(([heading, links]) => (
          <div key={heading}>
            <h4 className="text-sm text-muted-foreground">{heading}</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-foreground/85">
              {links.map(([label, href]) => <li key={label}><a href={href} className="hover:text-keep" target={href.startsWith('http') ? '_blank' : undefined} rel={href.startsWith('http') ? 'noreferrer' : undefined}><ScrambleText text={label} /></a></li>)}
            </ul>
          </div>
        ))}
      </div>
    </div>
    <div className="mx-auto mt-16 flex max-w-6xl flex-col gap-3 border-t border-border py-6 text-xs text-muted-foreground md:flex-row md:items-center md:justify-between">
      <span>© 2026 Bonsai · FSL-1.1-MIT</span>
      <span className="md:text-center">X, ChatGPT, Claude, and Gemini belong to their makers. Bonsai is independent.</span>
      <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="inline-flex items-center gap-1.5 self-start hover:text-foreground md:self-auto">back to top <ArrowUp className="h-3.5 w-3.5" /></button>
    </div>
    <DitherWordmark word="bonsai" className="mx-auto mt-6 h-[30vw] max-h-[420px] min-h-[140px] max-w-7xl" />
    <div className="absolute bottom-5 left-5 hidden items-center gap-2 rounded-full border border-border bg-obsidian/80 px-3 py-1.5 font-mono text-[11px] text-muted-foreground backdrop-blur-md sm:flex">
      <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-keep opacity-60" /><span className="relative h-2 w-2 rounded-full bg-keep" /></span>
      safe pace · ~40/day
    </div>
    <span className="sr-only">Canonical site {SITE_URL}</span>
  </footer>;
}
