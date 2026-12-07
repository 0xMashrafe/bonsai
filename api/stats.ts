import { sendJson, supabaseCount, type ApiRequest, type ApiResponse } from './_shared.js';

async function githubDownloads(): Promise<number> {
  try {
    const response = await fetch('https://api.github.com/repos/0xMashrafe/bonsai/releases?per_page=100', {
      headers: {
        Accept: 'application/vnd.github+json',
        ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
      },
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) return 0;
    const releases = await response.json() as { assets?: { name?: string; download_count?: number }[] }[];
    return releases.reduce((total, release) => total + (release.assets ?? [])
      .filter(asset => asset.name === 'bonsai-chrome.zip')
      .reduce((sum, asset) => sum + (asset.download_count ?? 0), 0), 0);
  } catch {
    return 0;
  }
}

export default async function handler(_req: ApiRequest, res: ApiResponse) {
  const [site, github] = await Promise.all([supabaseCount('downloads'), githubDownloads()]);
  sendJson(res, 200, {
    site: site ?? 0,
    github,
    total: (site ?? 0) + github,
    configured: site !== null,
  }, { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' });
}
