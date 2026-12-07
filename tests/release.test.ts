import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const files = [
  'web/src/components/bonsai/Landing.tsx',
  'entrypoints/sidepanel/App.tsx',
  'README.md',
];

describe('release configuration', () => {
  it('deploys the packaged site and only rewrites studio routes', () => {
    const config = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
      buildCommand: string;
      outputDirectory: string;
      rewrites: { source: string; destination: string }[];
    };
    expect(config.buildCommand).toBe('npm run package');
    expect(config.outputDirectory).toBe('dist/web');
    expect(config.rewrites.length).toBeGreaterThan(0);
    expect(config.rewrites.every(route => route.source.startsWith('/studio'))).toBe(true);
    expect(config.rewrites.every(route => route.destination === '/index.html')).toBe(true);
  });

  it('points every GitHub link at the original repository', () => {
    const links = files.flatMap(file => [...readFileSync(file, 'utf8').matchAll(/https:\/\/github\.com\/[^\s)"']+/g)].map(match => match[0]));
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(link.startsWith('https://github.com/0xMashrafe/bonsai')).toBe(true);
  });

  it('keeps package and changelog on v2.0.0', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
    expect(pkg.version).toBe('2.0.0');
    expect(readFileSync('CHANGELOG.md', 'utf8')).toContain('## v2.0.0');
  });
});
