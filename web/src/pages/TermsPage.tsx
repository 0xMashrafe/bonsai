import { SiteFooter } from '../components/bonsai/SiteFooter';
import { SiteHeader } from '../components/bonsai/SiteHeader';
import { GITHUB_URL, LICENSE_URL } from '../site-content';

export function TermsPage() {
  return <div data-page="terms" className="min-h-screen overflow-x-hidden bg-black text-foreground">
    <SiteHeader />
    <main className="relative z-10 px-5 pb-24 pt-36">
      <article className="mx-auto max-w-3xl">
        <span className="font-mono text-xs text-keep">terms</span>
        <h1 className="display mt-4 text-5xl">Terms of Use</h1>
        <p className="mt-4 text-sm text-muted-foreground">Last updated: December 2026</p>
        <div className="legal-copy mt-10">
          <h2>Personal use</h2>
          <p>Bonsai is free for personal use under the Functional Source License, version 1.1, with an MIT future license. You may inspect, use, and modify the code for personal purposes. Competing commercial products are not permitted while the FSL applies. Each release converts to MIT two years after publication.</p>
          <p>Read the full <a href={LICENSE_URL} target="_blank" rel="noreferrer">FSL-1.1-MIT license</a>.</p>
          <h2>Your X account</h2>
          <p>You are responsible for the actions you approve on your own X account. Bonsai is a local tool. It does not control X, guarantee uninterrupted service, or promise that X will never limit an account. Use practice mode first and keep the built-in slow pace.</p>
          <h2>No account or payment</h2>
          <p>Bonsai does not create a Bonsai account, collect payment, or hold a password. The website and extension are provided as-is, without warranties of any kind.</p>
          <h2>Independence</h2>
          <p>Bonsai is independent. It is not affiliated with X, OpenAI, Anthropic, Google, or any other AI service mentioned on this site. Their names and marks belong to their owners.</p>
          <h2>Changes</h2>
          <p>These terms may change with future releases. The current version is always published at this URL. Questions can be opened at <a href={GITHUB_URL} target="_blank" rel="noreferrer">github.com/0xMashrafe/bonsai</a>.</p>
        </div>
      </article>
    </main>
    <SiteFooter />
  </div>;
}
