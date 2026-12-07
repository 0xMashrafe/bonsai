import { BONSAI_VERSION, allowedDownloadSource, insertRow, type ApiRequest, type ApiResponse } from './_shared.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const source = allowedDownloadSource(req.query?.source);
  await insertRow('downloads', { version: BONSAI_VERSION, source, created_at: new Date().toISOString() });
  res.statusCode = 302;
  res.setHeader('Location', '/downloads/bonsai-chrome.zip');
  res.setHeader('Cache-Control', 'no-store');
  res.end();
}
