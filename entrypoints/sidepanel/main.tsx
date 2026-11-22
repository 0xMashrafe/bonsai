import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './styles.css';
import { createRoot } from 'react-dom/client';
import { App } from './App';

const demo = new URLSearchParams(window.location.search).get('demo') === '1';
createRoot(document.getElementById('root')!).render(<App demo={demo} />);
