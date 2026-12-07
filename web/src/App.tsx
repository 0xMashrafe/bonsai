import { ArrowRight } from 'lucide-react';
import { BonsaiMark } from './components/bonsai/marks';
import { Landing } from './components/bonsai/Landing';
import { DownloadPage } from './pages/DownloadPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { TermsPage } from './pages/TermsPage';
import { useSiteEffects } from './useSiteEffects';

export { Landing as default };

export function Site({ path }: { path: string }) {
  useSiteEffects();
  if (path === '/download') return <DownloadPage />;
  if (path === '/terms') return <TermsPage />;
  if (path === '/privacy') return <PrivacyPage />;
  if (path === '/') return <Landing />;
  return <NotFound />;
}

export function NotFound() {
  return <main className="grid min-h-screen place-items-center bg-background px-5 text-center text-foreground">
    <div className="max-w-md">
      <BonsaiMark className="mx-auto h-14 w-14" />
      <span className="mt-6 block font-mono text-xs text-keep">404</span>
      <h1 className="display mt-3 text-4xl">This branch does not lead anywhere.</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">The page may have been pruned. The garden is still here.</p>
      <a href="/" className="mt-7 inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background hover:bg-foreground/85">Return to Bonsai <ArrowRight className="h-4 w-4" /></a>
    </div>
  </main>;
}
