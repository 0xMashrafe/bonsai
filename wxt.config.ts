import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';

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
    name: 'Bonsai — Feed curation studio',
    short_name: 'Bonsai',
    description: 'Curate your X following graph locally, thoughtfully, and at your own pace.',
    version: '0.1.0',
    minimum_chrome_version: '114',
    permissions: ['storage', 'alarms', 'tabs', 'sidePanel'],
    host_permissions: ['https://x.com/*'],
    optional_host_permissions: [
      'https://openrouter.ai/*',
      'https://api.openai.com/*',
      'https://generativelanguage.googleapis.com/*',
      'http://localhost/*',
      'http://127.0.0.1/*',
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
