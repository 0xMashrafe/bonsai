import { mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const source = resolve('.output/chrome-mv3/manifest.json');
if (!existsSync(source)) throw new Error('Missing production manifest. Run npm run build before starting the site.');
mkdirSync(resolve('web/public'), { recursive: true });
copyFileSync(source, resolve('web/public/manifest.json'));
copyFileSync(resolve('public/bonsai-mark.svg'), resolve('web/public/bonsai-mark.svg'));
console.log('Synced production manifest and brand asset to web/public/');
