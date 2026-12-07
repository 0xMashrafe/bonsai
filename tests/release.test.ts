import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const files = [
  'web/src/components/bonsai/Landing.tsx',
  'entrypoints/sidepanel/App.tsx',
  'README.md',
];

describe('release configuration', () => {
  it('deploys the packaged site with a rewrite for every static route', () => {
    const config = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
      buildCommand: string;
      outputDirectory: string;
      rewrites: { source: string; destination: string }[];
    };
    expect(config.buildCommand).toBe('npm run package');
    expect(config.outputDirectory).toBe('dist/web');
    expect(config.rewrites.length).toBeGreaterThan(0);
    expect(config.rewrites).toEqual(expect.arrayContaining([
      { source: '/download', destination: '/download/index.html' },
      { source: '/terms', destination: '/terms/index.html' },
      { source: '/privacy', destination: '/privacy/index.html' },
      { source: '/studio', destination: '/studio/index.html' },
      { source: '/studio/(.*)', destination: '/studio/index.html' },
    ]));
    expect(config.rewrites.some(route => route.source === '/(.*)')).toBe(false);
  });

  it('points every GitHub link at the original repository', () => {
    const links = files.flatMap(file => [...readFileSync(file, 'utf8').matchAll(/https:\/\/github\.com\/[^\s)"']+/g)].map(match => match[0]));
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(link.startsWith('https://github.com/0xMashrafe/bonsai')).toBe(true);
  });

  it('keeps package and changelog on v2.1.0', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
    expect(pkg.version).toBe('2.1.0');
    expect(readFileSync('CHANGELOG.md', 'utf8')).toContain('## v2.1.0');
    const site = readFileSync('web/src/site-content.ts', 'utf8');
    expect(site).toContain(`export const VERSION = '${pkg.version}';`);
    expect(readFileSync('web/public/llms.txt', 'utf8')).toContain(`# Bonsai v${pkg.version}`);
  });


  it('ships discovery files and a generated download checksum', () => {
    for (const file of ['web/public/robots.txt', 'web/public/sitemap.xml', 'web/public/llms.txt', 'web/public/download-meta.json']) {
      expect(readFileSync(file, 'utf8').length).toBeGreaterThan(20);
    }
    const meta = JSON.parse(readFileSync('web/public/download-meta.json', 'utf8')) as { version: string; sha256: string; size: number };
    const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
    expect(meta.version).toBe(pkg.version);
    expect(meta.version).toBe('2.1.0');
    expect(meta.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(meta.size).toBeGreaterThan(100_000);
  });
});
