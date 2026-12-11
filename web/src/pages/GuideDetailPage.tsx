import { useEffect } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { SiteFooter } from '../components/bonsai/SiteFooter';
import { SiteHeader } from '../components/bonsai/SiteHeader';
import { TactileButton } from '../components/bonsai/TactileButton';
import { applyHeadMeta } from '../head-sync';
import { getGuideBySlug, getRelatedGuides } from '../guides-content';
import { SITE_URL } from '../site-content';
import { NotFound } from './NotFoundPage';

export function GuideDetailPage({ slug }: { slug: string }) {
  const guide = getGuideBySlug(slug);

  useEffect(() => {
    if (guide) {
      applyHeadMeta({
        title: guide.title,
        description: guide.description,
        canonical: `${SITE_URL}/guides/${guide.slug}`,
        image: `${SITE_URL}/og-image.png`,
      });
    } else {
      document.title = 'Page not found · Bonsai';
    }
    const footer = document.querySelector<HTMLElement>('footer[data-reveal]');
    footer?.classList.add('is-visible');
  }, [guide]);

  if (!guide) return <NotFound />;

  const related = getRelatedGuides(guide);

  return (
    <div data-page={`guide-${guide.slug}`} className="min-h-screen overflow-x-hidden bg-black text-foreground">
      <SiteHeader />
      <main className="relative z-10 px-5 pb-24 pt-32 sm:pt-36">
        <article className="mx-auto max-w-3xl">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground">
            <a href="/" className="hover:text-keep">Home</a>
            <span aria-hidden="true">/</span>
            <a href="/guides" className="hover:text-keep">Guides</a>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-foreground">{guide.category}</span>
          </nav>

          <header className="mt-8">
            <div className="flex flex-wrap items-center gap-3">
              <span className="pill-muted text-keep">{guide.category}</span>
              <span className="font-mono text-xs text-muted-foreground">
                {guide.readingTime} · updated {guide.updatedAt}
              </span>
            </div>
            <h1 className="display mt-5 text-4xl sm:text-5xl">{guide.h1}</h1>
            <div className="mt-6 space-y-4 text-base leading-relaxed text-muted-foreground sm:text-[1.02rem]">
              {guide.intro.map(paragraph => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </header>

          <aside aria-label="Short answer" className="mt-8 rounded-2xl border border-keep/30 bg-obsidian p-5 sm:p-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-keep">Short Answer</p>
            <p className="mt-2.5 text-sm leading-relaxed text-foreground sm:text-base">{guide.shortAnswer}</p>
          </aside>

          {guide.table && (
            <div
              tabIndex={0}
              role="region"
              aria-label={guide.table.caption}
              className="mt-10 overflow-x-auto rounded-2xl border border-border bg-obsidian focus-visible:outline-2 focus-visible:outline-keep"
            >
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <caption className="border-b border-border px-3 py-2.5 text-left font-mono text-xs text-foreground sm:px-4 sm:py-3">
                  {guide.table.caption}
                </caption>
                <thead>
                  <tr className="border-b border-border bg-black/40 text-foreground">
                    {guide.table.headers.map(header => (
                      <th key={header} scope="col" className="px-3 py-2.5 font-medium sm:px-4 sm:py-3">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-muted-foreground">
                  {guide.table.rows.map(row => (
                    <tr key={row[0]}>
                      {row.map((cell, cellIndex) => (
                        <td
                          key={`${row[0]}-${cellIndex}`}
                          className={cellIndex === 0 ? 'px-4 py-3 font-medium text-foreground align-top' : 'px-4 py-3 align-top leading-relaxed'}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-12 space-y-12">
            {guide.sections.map(section => (
              <section key={section.id} aria-labelledby={section.id}>
                <h2 id={section.id} className="text-2xl font-medium tracking-[-0.025em] text-foreground sm:text-[1.65rem]">
                  {section.heading}
                </h2>
                <p className="mt-3 rounded-xl border-l-2 border-keep/70 bg-obsidian px-4 py-3 text-sm leading-relaxed text-foreground sm:text-[0.95rem]">
                  {section.directAnswer}
                </p>
                <div className="mt-4 space-y-4 text-[0.95rem] leading-[1.75] text-muted-foreground">
                  {section.paragraphs.map(paragraph => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
                {section.bullets && (
                  <ul className="mt-5 space-y-3">
                    {section.bullets.map(bullet => (
                      <li key={bullet.label} className="rounded-xl border border-border bg-obsidian p-4 text-sm leading-relaxed text-muted-foreground">
                        <span className="font-mono text-xs text-keep">{bullet.label}: </span>
                        <span className="text-foreground/90">{bullet.text}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {section.steps && (
                  <ol className="mt-5 space-y-3">
                    {section.steps.map((step, index) => (
                      <li key={step.title} className="rounded-xl border border-border bg-obsidian p-4">
                        <div className="font-mono text-xs text-keep">Step 0{index + 1}</div>
                        <h3 className="mt-1 text-base font-medium text-foreground">{step.title}</h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.detail}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            ))}
          </div>

          <section aria-labelledby="guide-faqs" className="mt-14 border-t border-border pt-10">
            <h2 id="guide-faqs" className="text-2xl font-medium tracking-[-0.025em] text-foreground">
              Frequently asked questions
            </h2>
            <dl className="mt-6 space-y-4">
              {guide.faqs.map(faq => (
                <div key={faq.question} className="rounded-2xl border border-border bg-obsidian p-5">
                  <dt className="text-base font-semibold text-foreground">{faq.question}</dt>
                  <dd className="mt-2 text-sm leading-relaxed text-muted-foreground">{faq.answer}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="related-guides" className="mt-14 border-t border-border pt-10">
            <h2 id="related-guides" className="font-mono text-xs uppercase tracking-[0.08em] text-keep">
              Related guides
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {related.map(item => (
                <a
                  key={item.slug}
                  href={`/guides/${item.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-border bg-obsidian p-5 transition-colors hover:border-keep/40"
                >
                  <div>
                    <div className="font-mono text-[11px] text-keep">{item.category}</div>
                    <h3 className="mt-2 text-base font-semibold leading-snug text-foreground group-hover:text-keep">
                      {item.h1}
                    </h3>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground group-hover:text-foreground">
                    Read next <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </a>
              ))}
            </div>
          </section>

          <aside aria-label="Download Bonsai" className="mt-12 rounded-2xl border border-border bg-obsidian p-6 sm:p-7">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Ready to tidy your X list slowly on desktop?
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
              Bonsai stays in Chrome local storage on your computer, locks mutuals by default, and pauses automatically if X slows down. Free and open source.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <TactileButton href="/download?source=guide">Download Bonsai</TactileButton>
              <a href="/guides" className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground hover:text-foreground">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> All guides
              </a>
            </div>
          </aside>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
