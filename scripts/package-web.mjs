import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, copyFileSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const archives = existsSync(resolve('.output'))
  ? readdirSync(resolve('.output'))
    .filter(file => file.endsWith('-chrome.zip') && !file.includes('sources'))
    .map(file => ({ file, mtime: statSync(resolve('.output', file)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime)
    .map(entry => entry.file)
  : [];
if (!archives.length) throw new Error('No WXT Chrome archive found. Run npm run zip first.');
mkdirSync(resolve('web/public/downloads'), { recursive: true });
copyFileSync(resolve('.output', archives[0]), resolve('web/public/downloads/bonsai-chrome.zip'));
const zip = readFileSync(resolve('.output', archives[0]));
const pkg = JSON.parse(readFileSync(resolve('package.json'), 'utf8'));
const meta = {
  version: pkg.version,
  filename: 'bonsai-chrome.zip',
  size: statSync(resolve('.output', archives[0])).size,
  sha256: createHash('sha256').update(zip).digest('hex'),
};
writeFileSync(resolve('web/public/download-meta.json'), `${JSON.stringify(meta, null, 2)}\n`);
console.log(`Wrote download-meta.json for ${meta.version} (${meta.sha256.slice(0, 12)}…)`);
mkdirSync(resolve('dist'), { recursive: true });
copyFileSync(resolve('.output', archives[0]), resolve('dist/bonsai-chrome.zip'));
console.log(`Packaged ${archives[0]} as bonsai-chrome.zip`);
const built = spawnSync('npm', ['run', 'build:web'], { stdio: 'inherit', shell: process.platform === 'win32' });
if (built.status !== 0) process.exit(built.status ?? 1);
