import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';

const { version } = JSON.parse(readFileSync(resolve('package.json'), 'utf8')) as { version: string };

const toolbarIcons = {
  16: '/icon/16.png',
  32: '/icon/32.png',
  48: '/icon/48.png',
  128: '/icon/128.png',
};

// WXT config: https://wxt.dev/guide/essentials/config/manifest.html
// Tailwind 4 Vite integration: https://tailwindcss.com/docs/installation/using-vite
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'Bonsai',
    short_name: 'Bonsai',
    description: 'A local-first side panel for curating your X following list, slowly and safely.',
    version,
    minimum_chrome_version: '114',
    permissions: ['storage', 'alarms', 'tabs', 'sidePanel'],
    host_permissions: ['https://x.com/*'],
    optional_host_permissions: [
      'https://openrouter.ai/*',
      'https://api.openai.com/*',
      'https://generativelanguage.googleapis.com/*',
      'http://localhost/*',
      'http://127.0.0.1/*',
      'https://bonsai-x.vercel.app/*',
    ],
    icons: toolbarIcons,
    action: {
      default_title: 'Open Bonsai',
      default_icon: toolbarIcons,
    },
  },
  vite: () => ({
    plugins: [tailwindcss()],
  }),
});
