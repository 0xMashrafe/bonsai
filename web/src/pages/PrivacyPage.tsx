import { SiteFooter } from '../components/bonsai/SiteFooter';
import { SiteHeader } from '../components/bonsai/SiteHeader';
import { GITHUB_URL } from '../site-content';

export function PrivacyPage() {
  return <div data-page="privacy" className="min-h-screen overflow-x-hidden bg-black text-foreground">
    <SiteHeader />
    <main className="relative z-10 px-5 pb-24 pt-36">
      <article className="mx-auto max-w-3xl">
        <span className="font-mono text-xs text-keep">privacy</span>
        <h1 className="display mt-4 text-5xl">Privacy Policy</h1>
        <p className="mt-4 text-sm text-muted-foreground">Last updated: December 2026</p>
        <div className="legal-copy mt-10">
          <h2>The short version</h2>
          <p>Bonsai keeps your X data on your device. The extension does not call a Bonsai server, send silent download pings, or create automatic crash reports. Your X data and AI keys never leave your browser. This website counts anonymous downloads and accepts reports only when you choose to send one.</p>
          <h2>X data</h2>
          <p>Profiles, bios, follower counts, decisions, and history are stored in Chrome local storage. They are not uploaded to Bonsai. The extension reads responses X already loaded and makes no extra X profile requests.</p>
          <h2>Cookies and local storage</h2>
          <p>This website uses no advertising cookies and no tracking cookies. Website local storage is used only to remember whether sound is muted. The extension stores its data in Chrome local storage on your device.</p>
          <p>The website uses cookieless, privacy friendly Vercel Web Analytics for aggregate page counts. It sets no cookies, collects no personal data, and never runs inside the extension.</p>
          <h2>Downloads</h2>
          <p>The download counter records an anonymous count with a version and a broad source label. It does not store your IP address, user agent, X handle, or account. The count may also include public GitHub release download numbers.</p>
          <h2>Bug reports</h2>
          <p>Bug reports are opt-in only. The extension shows the exact sanitized text before anything is sent. Handles, profile URLs, email addresses, and bio text are removed. Nothing is sent until you press Send report. You can always use the GitHub Issues link instead.</p>
          <h2>AI services</h2>
          <p>If you connect an AI service, your browser talks directly to that service using your own key. Bonsai never proxies or stores the key. Each provider has its own privacy policy.</p>
          <h2>Contact</h2>
          <p>Privacy questions can be opened at <a href={GITHUB_URL} target="_blank" rel="noreferrer">github.com/0xMashrafe/bonsai</a>.</p>
        </div>
      </article>
    </main>
    <SiteFooter />
  </div>;
}
