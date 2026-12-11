import { Landing } from './components/bonsai/Landing';
import { DownloadPage } from './pages/DownloadPage';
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
  if (path === '/') return <Landing />;
  return <NotFound />;
}
