import { ArrowUpRight, Download, Hourglass, Lock, ShieldAlert, FlaskConical, Undo2 } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { ASCIIWake } from './dither';
import { LivingDitherField } from './living';
import { AiPill, BonsaiMark, BrandIcon, GithubMark, XMark } from './marks';
import { LiveDemo } from './LiveDemo';
import { MagneticDotGrid } from './MagneticDotGrid';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';
import { TactileButton } from './TactileButton';

export const GITHUB_URL = 'https://github.com/0xMashrafe/bonsai';
export const RELEASES_URL = `${GITHUB_URL}/releases`;
export const LICENSE_URL = `${GITHUB_URL}/blob/main/LICENSE.md`;

function Hero() {
  const copy = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        if (copy.current) copy.current.style.transform = `translate3d(0, ${Math.min(320, window.scrollY) * 0.05}px, 0)`;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); if (frame) window.cancelAnimationFrame(frame); };
  }, []);

  return (
    <section id="top" className="px-5 pb-28 pt-36">
      <div ref={copy} className="mx-auto max-w-3xl text-center will-change-transform">
        <span className="inline-flex rounded-full border border-border bg-obsidian px-3 py-1 font-mono text-xs text-muted-foreground">works in chrome · brave · edge · <span className="ml-1 text-keep">100% free</span></span>
        <h1 className="display mt-6 text-5xl sm:text-7xl">
          <span className="block whitespace-nowrap text-[#FAFAFA]">clean up your{' '}
            <span className="inline-grid h-[0.9em] w-[0.9em] translate-y-[0.08em] place-items-center rounded-[0.2em] border border-border bg-obsidian align-baseline"><XMark className="h-[0.55em] w-[0.55em]" /></span></span>
          <span className="text-tide block">following list.</span>
        </h1>
        <p className="mx-auto mt-6 text-lg leading-relaxed text-muted-foreground">
          <span className="block sm:whitespace-nowrap">use <AiPill name="ChatGPT" />, <AiPill name="Claude" />, or <AiPill name="Gemini" /> to cut noise and keep signal.</span>
          <span className="block">runs slowly in your browser so your X account stays safe.</span>
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <TactileButton href="/download?source=hero"><Download className="h-4 w-4" /> download for chrome</TactileButton>
          <TactileButton href="/studio" variant="secondary">try live studio</TactileButton>
          <TactileButton href={GITHUB_URL} variant="secondary"><GithubMark className="h-4 w-4" /> star on github</TactileButton>
        </div>
        <div className="hero-meta mx-auto mt-7 inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-2xl border border-white/10 bg-black/70 px-4 py-2 font-mono text-xs text-[#D4D4D8] backdrop-blur-md sm:rounded-full">
          <span>direct download</span>
          <span aria-hidden className="text-white/35">·</span>
          <a href={RELEASES_URL} target="_blank" rel="noreferrer" className="text-foreground underline decoration-white/25 underline-offset-4 hover:text-keep">release notes on github</a>
          <span aria-hidden className="text-white/35">·</span>
          <span>no signup, no card</span>
        </div>
      </div>
      <LiveDemo />
    </section>
  );
}

function WorksWith() {
  return (
    <section data-reveal className="mt-8 border-y border-border px-5 py-6">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm text-muted-foreground">
        <span className="font-mono text-xs">works with</span>
        {['ChatGPT', 'Claude', 'Gemini', 'Grok', 'DeepSeek'].map(name => <span key={name} className="inline-flex items-center gap-2 font-medium text-foreground/80"><BrandIcon name={name} className="h-4 w-4" />{name}</span>)}
        <span className="font-mono text-xs">or your own key</span>
      </div>
    </section>
  );
}

const STEPS: { title: string; description: string; ui: ReactNode }[] = [
  { title: 'add bonsai', description: 'unzip and drop it into Chrome. no signup, no card, no password.', ui: <div className="flex items-center gap-2"><div className="grid h-8 w-8 place-items-center rounded-md border border-border"><BonsaiMark className="h-4 w-4" /></div><div className="h-1.5 flex-1 rounded bg-keep/70" /><span className="font-mono text-[10px] text-keep">added</span></div> },
  { title: 'scan your list', description: 'open x.com/following and press scan. people who follow you back are locked safe automatically.', ui: <div className="space-y-1.5 font-mono text-[10px]"><div className="flex justify-between"><span>@close_fren</span><Lock className="h-3 w-3 text-keep" /></div><div className="flex justify-between text-muted-foreground"><span>scanning 412...</span><span>▮▮▮▯</span></div></div> },
  { title: 'let ai sort the noise', description: 'tell your favorite AI who you want to keep. review anything unsure in seconds.', ui: <div className="flex flex-wrap gap-1 font-mono text-[10px]"><span className="rounded-full bg-keep/10 px-2 text-keep">keep 186</span><span className="rounded-full bg-cut/10 px-2 text-cut">cut 201</span><span className="rounded-full bg-secondary px-2 text-muted-foreground">unsure 25</span></div> },
  { title: 'unfollow slowly', description: 'bonsai trims 8 to 10 accounts an hour while you browse, then rests like a human.', ui: <div className="flex items-end gap-1" aria-hidden>{[3, 5, 2, 6, 0, 0, 4, 5, 3, 0, 6, 2].map((height, index) => <span key={index} className="w-2 rounded-sm bg-keep/70" style={{ height: 4 + height * 4 }} />)}</div> },
];

function HowItWorks() {
  return (
    <section id="how" data-reveal className="px-5 py-32">
      <div className="mx-auto max-w-6xl">
        <h2 className="display text-4xl sm:text-5xl"><span className="block">from messy feed to</span><span className="block text-muted-foreground">clean signal in two minutes.</span></h2>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <div key={step.title} className="flex flex-col rounded-2xl border border-border bg-obsidian p-5">
              <span className="font-mono text-sm text-keep">{index + 1}</span>
              <div className="my-5 flex h-20 items-center rounded-xl border border-border bg-background p-3"><div className="w-full">{step.ui}</div></div>
              <h3 className="text-lg font-semibold tight">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Safety() {
  const pillars = [
    { icon: <Hourglass className="h-5 w-5" />, title: 'human rhythm', description: 'random breaks, active daytime hours only, never more than about 40 a day.' },
    { icon: <FlaskConical className="h-5 w-5" />, title: 'practice mode first', description: 'test the entire flow with zero real unfollows until you feel ready.' },
    { icon: <ShieldAlert className="h-5 w-5" />, title: 'auto-pause shield', description: 'stops for 24 hours if X shows any slowdown, plus a full undo list.', extra: <Undo2 className="h-3.5 w-3.5" /> },
  ];
  return (
    <section id="safety" data-reveal className="px-5 py-20">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl border border-border bg-obsidian p-8 sm:p-14">
        <div className="grain pointer-events-none absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64 opacity-45"><LivingDitherField shape="mist" pixel={3} intensity={0.95} /></div>
        <div className="relative">
          <span className="font-mono text-xs text-keep">safety</span>
          <h2 className="display mt-3 text-4xl sm:text-5xl"><span className="block">built to keep your</span><span className="block text-muted-foreground"><XMark className="inline h-[0.78em] w-[0.78em] -translate-y-[0.06em]" /> account safe.</span></h2>
          <div className="mt-12 grid gap-6 sm:grid-cols-3">
            {pillars.map(pillar => (
              <div key={pillar.title} className="rounded-2xl border border-border bg-background/70 p-5 backdrop-blur-sm">
                <div className="grid h-10 w-10 place-items-center rounded-lg border border-keep/30 text-keep">{pillar.icon}</div>
                <h3 className="mt-4 font-semibold">{pillar.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{pillar.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Free() {
  return (
    <section data-reveal className="px-5 py-32">
      <p className="text-center text-lg"><span className="text-tide">for personal use, bonsai is</span></p>
      <ASCIIWake word="free" className="mx-auto mt-4 h-[38vw] max-h-[460px] min-h-[160px] max-w-7xl cursor-crosshair" />
      <ul className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-3 text-sm">
        {['$0, forever', 'runs on your own computer', 'source-available (FSL-1.1-MIT)'].map(item => <li key={item} className="flex items-center gap-2"><span className="h-2.5 w-2.5 bg-keep" />{item}</li>)}
      </ul>
    </section>
  );
}

export function Landing() {
  return (
    <div data-page="home" className="min-h-screen overflow-x-hidden bg-black text-foreground">
      <MagneticDotGrid />
      <SiteHeader />
      <div className="relative z-10">
        <Hero />
        <WorksWith />
        <HowItWorks />
        <Safety />
        <Free />
        <SiteFooter />
      </div>
    </div>
  );
}
