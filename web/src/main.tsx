import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import '../../entrypoints/sidepanel/styles.css';
import './styles.css';
import { createRoot } from 'react-dom/client';
import LandingPage, { NotFound } from './App';
import { App as Studio } from '../../entrypoints/sidepanel/App';

const root = createRoot(document.getElementById('root')!);
if (location.pathname === '/studio') {
  document.title = 'Interactive demo · Bonsai';
  root.render(<main className="standalone-studio"><Studio demo /></main>);
} else if (location.pathname === '/') {
  const canonical = document.createElement('link');
  canonical.rel = 'canonical';
  canonical.href = new URL('/', location.origin).href;
  document.head.append(canonical);
  root.render(<LandingPage />);
} else {
  document.title = 'Page not found · Bonsai';
  root.render(<NotFound />);
}
