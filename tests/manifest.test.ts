import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

interface TestManifest {
  version: string;
  permissions: string[];
  host_permissions: string[];
  optional_host_permissions: string[];
  side_panel: { default_path: string };
  action: { default_title: string };
  icons: Record<string, string>;
  content_scripts: { js: string[]; matches: string[]; run_at?: string; world?: string }[];
}

describe('production MV3 manifest', () => {
  const manifestPath = resolve('.output/chrome-mv3/manifest.json');
  if (!existsSync(manifestPath)) execFileSync('npm', ['run', 'build'], { stdio: 'inherit' });
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as TestManifest;

  it('stamps the package version into the production extension', () => {
    const pkg = JSON.parse(readFileSync(resolve('package.json'), 'utf8')) as { version: string };
    expect(manifest.version).toBe(pkg.version);
    expect(manifest.version).toBe('2.0.0');
  });

  it('requests only the four stated permissions and mandatory X origin', () => {
    expect([...manifest.permissions].sort()).toEqual(['alarms', 'sidePanel', 'storage', 'tabs']);
    expect(manifest.host_permissions).toEqual(['https://x.com/*']);
    expect(manifest.optional_host_permissions).toEqual(expect.arrayContaining(['https://openrouter.ai/*', 'https://api.openai.com/*', 'https://generativelanguage.googleapis.com/*', 'http://localhost/*', 'https://bonsai-x.vercel.app/*']));
    expect(manifest.permissions).not.toContain('scripting');
    expect(manifest.host_permissions).not.toContain('<all_urls>');
  });

  it('ships the docked side panel and both passive capture worlds', () => {
    expect(manifest.side_panel.default_path).toBe('sidepanel.html');
    expect(manifest.action.default_title).toBe('Open Bonsai');
    const sniffer = manifest.content_scripts.find(script => script.js.some(path => path.includes('x-sniffer')));
    const bridge = manifest.content_scripts.find(script => script.js.some(path => path.includes('x-bridge')));
    expect(sniffer).toMatchObject({ matches: ['https://x.com/*'], run_at: 'document_start', world: 'MAIN' });
    expect(bridge?.world ?? 'ISOLATED').toBe('ISOLATED');
  });

  it('contains every toolbar icon size', () => {
    expect(Object.keys(manifest.icons).sort()).toEqual(['128', '16', '32', '48']);
  });
});
