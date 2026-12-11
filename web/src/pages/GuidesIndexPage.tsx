import { useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import { SiteFooter } from '../components/bonsai/SiteFooter';
import { SiteHeader } from '../components/bonsai/SiteHeader';
import { TactileButton } from '../components/bonsai/TactileButton';
import { applyHeadMeta } from '../head-sync';
import { GUIDES, GUIDES_INDEX_META } from '../guides-content';
import { SITE_URL } from '../site-content';

export function GuidesIndexPage() {
  useEffect(() => {
    applyHeadMeta({
      title: GUIDES_INDEX_META.title,
      description: GUIDES_INDEX_META.description,
      canonical: `${SITE_URL}/guides`,
      image: `${SITE_URL}/og-image.png`,
    });
    const footer = document.querySelector<HTMLElement>('footer[data-reveal]');
    footer?.classList.add('is-visible');
  }, []);

  return (
    <div data-page="guides" className="min-h-screen overflow-x-hidden bg-black text-foreground">
      <SiteHeader />
      <main className="relative z-10 px-5 pb-24 pt-32 sm:pt-36">
        <div className="mx-auto max-w-3xl">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground">
            <a href="/" className="hover:text-keep">Home</a>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-foreground">Guides</span>
          </nav>

          <header className="mt-8">
            <span className="version-pill">guides · local-first notes</span>
            <h1 className="display mt-5 text-4xl sm:text-6xl">{GUIDES_INDEX_META.h1}</h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">{GUIDES_INDEX_META.lead}</p>
          </header>

          <section aria-labelledby="all-guides" className="mt-12">
            <h2 id="all-guides" className="font-mono text-xs uppercase tracking-[0.08em] text-keep">
              All guides ({GUIDES.length})
            </h2>
            <div className="mt-5 grid gap-4">
              {GUIDES.map((guide, index) => (
                <article key={guide.slug} className="rounded-2xl border border-border bg-obsidian p-6 transition-colors hover:border-keep/40">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-muted-foreground">
                    <span className="text-keep">0{index + 1} · {guide.category}</span>
                    <span>{guide.readingTime}</span>
                  </div>
                  <h3 className="mt-3 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                    <a href={`/guides/${guide.slug}`} className="hover:text-keep focus-visible:outline-none focus-visible:text-keep">
                      {guide.h1}
                    </a>
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-[0.95rem]">{guide.shortAnswer}</p>
                  <div className="mt-4">
                    <a
                      href={`/guides/${guide.slug}`}
                      className="inline-flex items-center gap-1.5 font-mono text-xs text-keep hover:underline"
                    >
                      Read guide <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <aside aria-label="Try Bonsai" className="mt-12 rounded-2xl border border-border bg-obsidian p-6 sm:p-7">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Rather test the workflow before reading more?
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
              Download the free unpacked Chrome extension for desktop, or rehearse Review, Queue, and Done tabs in practice mode with sample profiles.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <TactileButton href="/download?source=guides">Get Bonsai for Chrome</TactileButton>
              <a href="/studio" className="font-mono text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground">
                Open interactive Studio demo
              </a>
            </div>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
