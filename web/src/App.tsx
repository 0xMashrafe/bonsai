import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, Check, CheckCircle2, ChevronRight, CircleAlert, Clipboard, Clock3, Code2, ExternalLink, FileJson, FlaskConical, FolderOpen, KeyRound, LockKeyhole, Menu, MousePointer2, PackageOpen, ScanSearch, ShieldCheck, Sparkles, Sprout, TimerReset, X } from 'lucide-react';
import { gsap } from 'gsap';
import Lenis from 'lenis';
import { App as Studio } from '../../entrypoints/sidepanel/App';
import { BonsaiMark, Wordmark } from '../../entrypoints/sidepanel/components/Brand';
import { copyText } from '../../lib/clipboard';

const REPOSITORY = import.meta.env.VITE_GITHUB_REPO?.trim();
const LOCAL_DOWNLOAD = '/downloads/bonsai-chrome.zip';
const permissionReasons: Record<string, { title: string; body: ReactNode }> = {
  storage: { title: 'Keep your data on this device', body: <>Profiles, decisions, queue state, and optional keys use <code>chrome.storage.local</code>.</> },
  alarms: { title: 'Resume schedules safely', body: 'Restore the paced queue after an MV3 worker sleeps or your browser restarts.' },
  tabs: { title: 'Open and reuse X tabs', body: 'Detect your Following page and reuse one managed profile tab for approved actions.' },
  sidePanel: { title: 'Keep the studio docked', body: 'Open Bonsai beside X instead of losing context in a popup.' },
};

type Release = { url: string; version: string };
function useLatestRelease(): Release {
  const [release, setRelease] = useState<Release>({ url: LOCAL_DOWNLOAD, version: 'v0.1.0 local build' });
  useEffect(() => {
    if (!REPOSITORY) return;
    let active = true;
    fetch(`https://api.github.com/repos/${REPOSITORY}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } })
      .then(response => { if (!response.ok) throw new Error('Release unavailable'); return response.json(); })
      .then(data => {
        const asset = data.assets?.find((item: { name?: string; browser_download_url?: string }) => item.name?.endsWith('-chrome.zip') || item.name === 'bonsai-chrome.zip');
        if (active && asset?.browser_download_url) setRelease({ url: asset.browser_download_url, version: `${data.tag_name || 'Latest'} GitHub release` });
      })
      .catch(() => { if (active) setRelease(current => ({ ...current, version: 'Local build · release lookup unavailable' })); });
    return () => { active = false; };
  }, []);
  return release;
}

function DownloadLink({ release, className = '' }: { release: Release; className?: string }) {
  return <a className={`site-button primary ${className}`} href={release.url} download={release.url.startsWith('/') ? 'bonsai-chrome.zip' : undefined}><span>Download for Chrome</span><ArrowDown size={16} /></a>;
}

function useLandingMotion(root: React.RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
    if (reduced || !root.current) return;
    const context = gsap.context(() => {
      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from('[data-hero-copy]', { opacity: 0, y: 16, duration: .75 })
        .from('[data-demo]', { opacity: 0, x: 22, rotate: .3, duration: .9 }, '<.08')
        .from('[data-hero-proof]', { opacity: 0, duration: .5 }, '<.35');
    }, root);
    let lenis: Lenis | null = null;
    const smooth = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
    if (smooth) {
      lenis = new Lenis({ autoRaf: false, duration: .9 });
      const update = (time: number) => lenis?.raf(time * 1000);
      gsap.ticker.add(update);
      gsap.ticker.lagSmoothing(0);
      const previous = (lenis as unknown as { __bonsaiUpdate?: (time: number) => void }).__bonsaiUpdate;
      if (previous) gsap.ticker.remove(previous);
      (lenis as unknown as { __bonsaiUpdate?: (time: number) => void }).__bonsaiUpdate = update;
    }
    return () => {
      context.revert();
      if (lenis) {
        const update = (lenis as unknown as { __bonsaiUpdate?: (time: number) => void }).__bonsaiUpdate;
        if (update) gsap.ticker.remove(update);
        lenis.destroy();
      }
    };
  }, [root]);
}

function PermissionInspector() {
  const [manifest, setManifest] = useState<{ permissions?: string[]; host_permissions?: string[]; optional_host_permissions?: string[] } | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    fetch('/manifest.json').then(response => { if (!response.ok) throw new Error('Manifest unavailable'); return response.json(); })
      .then(data => { if (active) setManifest(data); })
      .catch(() => { if (active) setError('Build the extension to inspect its generated manifest.'); });
    return () => { active = false; };
  }, []);
  const permissions = manifest?.permissions ?? [];
  return <div className="permission-inspector" data-hero-proof>
    <div className="inspector-heading"><div><FileJson size={17} /><span>manifest.json</span><i>Generated from production build</i></div><span className="zero-badge"><ShieldCheck size={13} />0 external servers</span></div>
    <div className="manifest-code"><pre>{JSON.stringify({ permissions: manifest?.permissions ?? ['…'], host_permissions: manifest?.host_permissions ?? ['…'] }, null, 2)}</pre></div>
    <div className="permission-list">{permissions.map(permission => {
      const reason = permissionReasons[permission] ?? { title: permission, body: 'Review the generated permission before installing.' };
      return <div className="permission-row" key={permission}><span className="permission-check"><Check size={13} /></span><div><strong>{reason.title}</strong><p>{reason.body}</p></div><code>{permission}</code></div>;
    })}</div>
    {!!manifest?.host_permissions?.length && <div className="host-permission"><LockKeyhole size={13} /><span>Required host access is limited to</span><code>{manifest.host_permissions[0]}</code></div>}
    {error && <p className="inspector-error">{error}</p>}
  </div>;
}

function WorkflowStep({ number, icon, title, description, children }: { number: string; icon: ReactNode; title: string; description: string; children: ReactNode }) {
  return <article className="workflow-step"><div className="workflow-number">{number}</div><div className="workflow-copy"><span className="workflow-icon">{icon}</span><h3>{title}</h3><p>{description}</p></div><div className="workflow-visual">{children}</div></article>;
}

export default function LandingPage() {
  const root = useRef<HTMLDivElement>(null);
  const release = useLatestRelease();
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  useLandingMotion(root);
  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, []);
  const copyExtensions = async () => {
    await copyText('chrome://extensions');
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };
  return <div className="site-shell" ref={root}>
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="site-header"><a href="/" className="site-brand" aria-label="Bonsai home"><Wordmark /></a>
      <button className="menu-button" aria-expanded={menuOpen} aria-controls="site-nav" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} onClick={() => setMenuOpen(value => !value)}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
      <nav id="site-nav" className={menuOpen ? 'is-open' : ''} aria-label="Main navigation"><a href="#how" onClick={() => setMenuOpen(false)}>How it works</a><a href="#permissions" onClick={() => setMenuOpen(false)}>Permissions</a><a href="#install" onClick={() => setMenuOpen(false)}>Install</a><a href="/studio" className="nav-demo" onClick={() => setMenuOpen(false)}>Live demo <ArrowUpRight size={13} /></a></nav>
      <DownloadLink release={release} className="header-download" />
    </header>

    <main id="main" tabIndex={-1}>
      <section className="hero-section">
        <div className="hero-copy" data-hero-copy><div className="hero-note"><span className="live-mark" />Open source. Local by design.<span className="version-chip">MIT</span></div>
          <h1>A better feed is grown, not scrolled.</h1>
          <p className="hero-description">Bonsai helps you understand who you follow on X, decide with any AI, and prune the rest at a thoughtful pace. No subscription. No Bonsai server. No blind clicking.</p>
          <div className="hero-actions"><DownloadLink release={release} /><a className="site-button secondary" href="#demo"><span>Try the working demo</span><MousePointer2 size={16} /></a></div>
          <div className="hero-facts"><span><FlaskConical size={14} />Dry Run by default</span><span><KeyRound size={14} />No Bonsai account</span><span><Code2 size={14} />Open-source MIT</span></div>
          <p className="release-note">{release.version}<span>Chrome and Brave, Manifest V3</span></p>
        </div>
        <figure className="hero-demo" id="demo" data-demo>
          <div className="demo-label"><span><span className="live-mark" />Interactive demo</span><span>Sample profiles only. No X login.</span></div>
          <div className="demo-browser"><div className="browser-bar"><div className="browser-dots"><i /><i /><i /></div><div className="browser-address"><LockKeyhole size={11} /><span>x.com/you/following</span></div><span className="browser-panel-label"><BonsaiMark size={15} />Side panel</span></div><Studio demo embedded /></div>
          <figcaption>Scan, curate, and run a simulated action in the real Bonsai interface.</figcaption>
        </figure>
      </section>

      <section className="proof-strip" aria-label="Product principles"><div><strong>0</strong><span>Bonsai-operated servers</span></div><div><strong>4</strong><span>Focused studio surfaces</span></div><div><strong>24h</strong><span>Automatic safety lockout</span></div><div><strong>50</strong><span>Profiles in the free AI bridge</span></div></section>

      <section className="workflow-section" id="how">
        <div className="section-intro"><span className="section-label">A little less noise, a little more care</span><h2>Prune with intention.</h2><p>Bonsai is not another race to the unfollow button. Every step keeps context, judgment, and control with you.</p></div>
        <div className="workflow-steps">
          <WorkflowStep number="01" icon={<ScanSearch size={20} />} title="Scan without scraping" description="Open your Following page. Bonsai passively observes X responses already loading in the tab, merges DOM evidence, and protects mutuals before any decision happens.">
            <div className="capture-figure"><div className="capture-node"><span>X response</span><code>Following</code></div><div className="capture-line"><i /><span>already in your browser</span></div><div className="capture-node active"><span>Bonsai parser</span><code>zero new requests</code></div><div className="capture-branches"><span>followers</span><span>bio</span><span>posts</span><span>mutual</span></div></div>
          </WorkflowStep>
          <WorkflowStep number="02" icon={<Sparkles size={20} />} title="Curate with your own taste" description="Start with Zero Tweets or No Bio. Use ChatGPT, Claude, Gemini, or any model with the free copy bridge. Bring your own provider only if you want automatic batches.">
            <div className="verdict-figure"><div><span className="mini-avatar">N</span><span>Nous Research</span><b className="keep-text">Keep</b></div><p>Original research and open weights.</p><div><span className="mini-avatar clay">AI</span><span>10 AI Tools 🧵</span><b className="cut-text">Cut</b></div><p>Engagement bait, not original work.</p><div className="unsure-row"><CircleAlert size={13} />Unsure never enters the cut queue</div></div>
          </WorkflowStep>
          <WorkflowStep number="03" icon={<TimerReset size={20} />} title="Prune without rushing" description="Queue only approved cuts. Randomized waits, active hours, preflight checks, and post-click verification keep the process legible. A toast or repeated failed check opens the circuit for 24 hours.">
            <div className="schedule-figure"><div className="schedule-top"><span><Clock3 size={14} />Balanced pace</span><FlaskConical size={15} /></div><strong>8–10<span> / hour</span></strong><div className="schedule-track"><i /><i /><i /><i /><i /><i /><i /><i /></div><div className="schedule-bottom"><span>09:00</span><span>Randomized daily ceiling</span><span>23:00</span></div><div className="circuit-row"><ShieldCheck size={14} />Failed verification stops the queue</div></div>
          </WorkflowStep>
        </div>
      </section>

      <section className="permissions-section" id="permissions"><div className="permissions-copy"><span className="section-label">Trust should be inspectable</span><h2>Less “trust us.” More read it yourself.</h2><p>The production manifest requests four browser permissions and one required origin. BYOK provider origins stay optional until you choose automatic scoring.</p><ul><li><CheckCircle2 size={16} />No analytics or telemetry</li><li><CheckCircle2 size={16} />No hardcoded whitelist</li><li><CheckCircle2 size={16} />No remote account database</li><li><CheckCircle2 size={16} />Backups exclude provider keys</li></ul><a className="inline-source-link" href="/manifest.json" target="_blank" rel="noreferrer">Open the generated manifest <ExternalLink size={14} /></a></div><PermissionInspector /></section>

      <section className="install-section" id="install"><div className="install-heading"><span className="section-label">From ZIP to side panel</span><h2>About 30 seconds. No command line.</h2><p>Developer mode is required for unpacked extensions. Download the same archive verified by our production build.</p><DownloadLink release={release} /><span className="release-note">{release.version}</span></div>
        <ol className="install-steps"><li><span className="install-index">01</span><div><PackageOpen size={20} /><h3>Download and unzip</h3><p>Extract <code>bonsai-chrome.zip</code> somewhere you will keep it. Chrome loads the folder, not the ZIP itself.</p></div></li><li><span className="install-index">02</span><div><FolderOpen size={20} /><h3>Load the unpacked folder</h3><p>Enable Developer mode in Chrome or Brave, choose Load unpacked, then select the extracted folder.</p><button className="copy-url-button" onClick={() => void copyExtensions()}>{copied ? <Check size={14} /> : <Clipboard size={14} />}{copied ? 'Copied chrome://extensions' : 'Copy chrome://extensions'}</button></div></li><li><span className="install-index">03</span><div><Sprout size={20} /><h3>Open Following and Bonsai</h3><p>Visit <code>x.com/&lt;your-handle&gt;/following</code>, click the Bonsai toolbar icon, and start with a read-only scan.</p></div></li></ol>
      </section>

      <section className="safety-note"><FlaskConical size={24} /><div><h2>Safe enough to explore before it ever touches a click.</h2><p>Every real install starts empty with Dry Run on. Live Mode needs a completed simulation and a separate acknowledgement. Automation can still violate platform rules or trigger restrictions, so review X’s current Terms before enabling it.</p></div><a href="/studio" className="site-button secondary"><span>Open the full demo</span><ArrowUpRight size={16} /></a></section>

      <section className="faq-section"><div><span className="section-label">The useful fine print</span><h2>Questions worth asking.</h2></div><div className="faq-list">
        <details><summary>Does Bonsai call the X API?<ChevronRight size={16} /></summary><p>No extra X API calls are made by the scanner. It observes eligible GraphQL responses X already requests and merges visible DOM profile cells. X can change its private schemas, so the DOM fallback and fail-safe behavior matter.</p></details>
        <details><summary>Does AI decide who gets unfollowed?<ChevronRight size={16} /></summary><p>No. AI suggests Keep, Cut, or Unsure with a reason. Only accounts you explicitly mark Cut can enter the queue. Keep, Unscored, Unsure, mutual, and whitelisted accounts stay out.</p></details>
        <details><summary>Which AI provider does it use?<ChevronRight size={16} /></summary><p>Any chatbot through the free copy bridge, or optional direct browser requests to OpenRouter, OpenAI, Gemini’s OpenAI-compatible endpoint, or local Ollama. Your provider receives only the public profiles in the batches you run.</p></details>
        <details><summary>Is Live Mode guaranteed to be safe?<ChevronRight size={16} /></summary><p>No. Pacing and verification reduce avoidable risk, but they cannot guarantee platform compliance or prevent restrictions. Bonsai is independent of X and deliberately starts in Dry Run.</p></details>
        <details><summary>Where does my data go?<ChevronRight size={16} /></summary><p>Accounts, verdicts, queue state, history, and settings stay in local browser storage. There is no Bonsai backend. Data leaves only when you choose an AI provider or download your own backup.</p></details>
      </div></section>

      <section className="final-section"><BonsaiMark size={45} /><h2>Keep the people.<br />Lose the noise.</h2><p>Your feed can be a garden you tend, not a feed you endure.</p><DownloadLink release={release} /></section>
    </main>
    <footer className="site-footer"><a href="/" aria-label="Bonsai home"><Wordmark /></a><span>Prune with intention.</span><div><a href="/studio">Demo</a><a href="#permissions">Manifest</a><a href="#install">Install</a><span>MIT · 2026</span></div></footer>
  </div>;
}

export function NotFound() {
  return <main className="not-found"><BonsaiMark size={58} /><span>404</span><h1>This branch does not lead anywhere.</h1><p>The page may have been pruned. The studio is still here.</p><a className="site-button primary" href="/"><span>Return to Bonsai</span><ArrowRight size={16} /></a></main>;
}
