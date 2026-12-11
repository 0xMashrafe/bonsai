import { useEffect, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { playActionClick } from '../../../lib/sound';
import { SiteFooter } from '../components/bonsai/SiteFooter';
import { GithubMark } from '../components/bonsai/marks';
import { SiteHeader } from '../components/bonsai/SiteHeader';
import { ScrambleText } from '../components/bonsai/ScrambleText';
import { TactileButton } from '../components/bonsai/TactileButton';
import { DOWNLOAD_API, DOWNLOAD_FILE, FAQS, INSTALL_STEPS, LIMITS, PROS, SAFETY_RULES, downloadHref } from '../download-content';
import { GITHUB_URL, RELEASES_URL, VERSION } from '../site-content';

interface DownloadMeta { version: string; sha256: string; size: number; filename: string }

export function DownloadPage() {
  const [downloads, setDownloads] = useState<number | null>(null);
  const [meta, setMeta] = useState<DownloadMeta | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloadLink, setDownloadLink] = useState(`${DOWNLOAD_API}?source=download`);
  const [faqDownloadLink, setFaqDownloadLink] = useState(`${DOWNLOAD_API}?source=faq`);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const source = new URLSearchParams(location.search).get('source') ?? 'download';
    setDownloadLink(downloadHref(source));
    setFaqDownloadLink(downloadHref('faq'));
    fetch('/api/stats', { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (active && data && Number.isFinite(data.total)) setDownloads(data.total); })
      .catch(() => undefined);
    fetch('/download-meta.json')
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (active && data && typeof data.sha256 === 'string') setMeta(data); })
      .catch(() => undefined);
    return () => { active = false; controller.abort(); };
  }, []);

  const copyChecksum = async () => {
    if (!meta?.sha256) return;
    playActionClick();
    try {
      await navigator.clipboard.writeText(meta.sha256);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch { setCopied(false); }
  };

  return <div data-page="download" className="min-h-screen overflow-x-hidden bg-black text-foreground">
    <SiteHeader />
    <main className="relative z-10">
      <section className="px-5 pb-20 pt-36">
        <div className="mx-auto max-w-4xl text-center">
          <span className="version-pill"><ScrambleText text={`v${VERSION} · direct download`} /></span>
          <h1 className="display mt-6 text-5xl sm:text-7xl">get Bonsai.</h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">A calm, local-first way to clean up your X following list. No account, no card, no cloud.</p>
          <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <TactileButton href={downloadLink} download className="w-full sm:w-auto"><Download className="h-4 w-4" /> Download Bonsai v{VERSION} (.zip)</TactileButton>
            <TactileButton href={RELEASES_URL} variant="secondary" className="w-full sm:w-auto"><GithubMark className="h-4 w-4" /> GitHub Releases</TactileButton>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {downloads !== null && <span className="pill-muted">{downloads.toLocaleString('en')} downloads</span>}
            {meta ? <button type="button" className="pill-muted pill-button" onClick={() => void copyChecksum()} title={meta.sha256}>
              {copied ? <Check className="h-3 w-3 text-keep" /> : <Copy className="h-3 w-3" />}
              <span>SHA-256 {meta.sha256.slice(0, 12)}…</span>
            </button> : <a href={RELEASES_URL} target="_blank" rel="noreferrer" className="pill-muted">Checksum on GitHub</a>}
          </div>
          <p className="mt-4 font-mono text-xs text-muted-foreground">Chrome · Brave · Edge · Arc · desktop only</p>
        </div>
      </section>

      <section className="border-y border-border px-5 py-16" aria-labelledby="install">
        <div className="mx-auto max-w-6xl">
          <h2 id="install" className="display text-4xl">install in three quiet steps.</h2>
          <ol className="mt-9 grid gap-4 md:grid-cols-3">
            {INSTALL_STEPS.map((step, index) => <li key={step.title} className="rounded-2xl border border-border bg-obsidian p-5">
              <span className="font-mono text-sm text-keep">0{index + 1}</span>
              <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
            </li>)}
          </ol>
        </div>
      </section>

      <section className="px-5 py-20" aria-labelledby="rules">
        <div className="mx-auto max-w-5xl">
          <h2 id="rules" className="display text-4xl">slow by design.</h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">Bonsai makes the safe choice first. These limits are built in and cannot be bypassed.</p>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {SAFETY_RULES.map(([title, body]) => <div key={title} className="rounded-xl border border-border bg-obsidian p-4">
              <div className="font-mono text-[11px] text-keep">{title}</div>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{body}</p>
            </div>)}
          </div>
        </div>
      </section>

      <section className="px-5 py-20" aria-labelledby="honest">
        <div className="mx-auto max-w-6xl">
          <h2 id="honest" className="display text-4xl">honest from the start.</h2>
          <div className="mt-9 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-keep/25 bg-obsidian p-6">
              <h3 className="text-lg font-semibold text-keep">What Bonsai does well</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">{PROS.map(item => <li key={item} className="flex gap-2"><span className="text-keep">✓</span>{item}</li>)}</ul>
            </div>
            <div className="rounded-2xl border border-border bg-obsidian p-6">
              <h3 className="text-lg font-semibold">Current limitations</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">{LIMITS.map(item => <li key={item} className="flex gap-2"><span className="text-cut">·</span>{item}</li>)}</ul>
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 py-20" aria-labelledby="faq">
        <div className="mx-auto max-w-4xl">
          <h2 id="faq" className="display text-4xl">questions people actually ask.</h2>
          <div className="mt-8 divide-y divide-white/10 border-y border-white/10">
            {FAQS.map(faq => <details key={faq.question} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left font-medium">
                {faq.question}<span className="font-mono text-keep transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">{faq.answer}</p>
            </details>)}
          </div>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <TactileButton href={faqDownloadLink} download><Download className="h-4 w-4" /> Download Bonsai</TactileButton>
            <TactileButton href={GITHUB_URL} variant="secondary">view on github</TactileButton>
          </div>
          <p className="mt-5 text-center font-mono text-[11px] text-muted-foreground">Direct file: <a href={DOWNLOAD_FILE} className="underline decoration-white/20 underline-offset-4 hover:text-keep">{DOWNLOAD_FILE}</a></p>
        </div>
      </section>
    </main>
    <SiteFooter />
  </div>;
}
