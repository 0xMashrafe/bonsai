import { Landing } from './components/bonsai/Landing';
import { DownloadPage } from './pages/DownloadPage';
import { GuideDetailPage } from './pages/GuideDetailPage';
import { GuidesIndexPage } from './pages/GuidesIndexPage';
import { NotFound } from './pages/NotFoundPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { TermsPage } from './pages/TermsPage';
import { useSiteEffects } from './useSiteEffects';

export { Landing as default, NotFound };

export function Site({ path }: { path: string }) {
  useSiteEffects();
  if (path === '/download') return <DownloadPage />;
  if (path === '/terms') return <TermsPage />;
  if (path === '/privacy') return <PrivacyPage />;
  if (path === '/guides') return <GuidesIndexPage />;
  if (path.startsWith('/guides/')) return <GuideDetailPage slug={path.slice('/guides/'.length)} />;
  if (path === '/') return <Landing />;
  return <NotFound />;
}
