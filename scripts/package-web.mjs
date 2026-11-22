import { existsSync, mkdirSync, readdirSync, copyFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const archives = existsSync(resolve('.output')) ? readdirSync(resolve('.output')).filter(file => file.endsWith('-chrome.zip') && !file.includes('sources')) : [];
if (!archives.length) throw new Error('No WXT Chrome archive found. Run npm run zip first.');
mkdirSync(resolve('web/public/downloads'), { recursive: true });
copyFileSync(resolve('.output', archives[0]), resolve('web/public/downloads/bonsai-chrome.zip'));
mkdirSync(resolve('dist'), { recursive: true });
copyFileSync(resolve('.output', archives[0]), resolve('dist/bonsai-chrome.zip'));
console.log(`Packaged ${archives[0]} as bonsai-chrome.zip`);
const built = spawnSync('npm', ['run', 'build:web'], { stdio: 'inherit', shell: process.platform === 'win32' });
if (built.status !== 0) process.exit(built.status ?? 1);
copyFileSync(resolve('dist/web/index.html'), resolve('dist/web/404.html'));
