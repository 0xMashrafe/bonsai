import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';
import './styles.css';
import { createRoot } from 'react-dom/client';
import LandingPage, { NotFound } from './App';

const root = createRoot(document.getElementById('root')!);
const path = location.pathname;

if (path === '/studio') {
  document.title = 'Interactive demo · Bonsai';
  void Promise.all([
    import('../../entrypoints/sidepanel/styles.css'),
    import('../../entrypoints/sidepanel/App'),
  ]).then(([, { App }]) => {
    root.render(<main className="standalone-studio"><App demo /></main>);
  });
} else if (path === '/') {
  const canonical = document.createElement('link');
  canonical.rel = 'canonical';
  canonical.href = new URL('/', location.origin).href;
  document.head.append(canonical);
  root.render(<LandingPage />);
} else {
  document.title = 'Page not found · Bonsai';
  root.render(<NotFound />);
}
