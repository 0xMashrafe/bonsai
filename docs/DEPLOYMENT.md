# Deployment

- **Production:** https://bonsai-x.vercel.app
- **Repository:** https://github.com/0xMashrafe/bonsai
- **Production branch:** `main`

Every push to `main` runs the GitHub **CI** workflow (`npm run check` and `npm audit`) and triggers a Vercel production deployment. Vercel builds with `npm run package` and serves `dist/web`.

The site serves its packaged ZIP at `/downloads/bonsai-chrome.zip`. The release workflow attaches the same archive to GitHub Releases as `bonsai-chrome.zip`.

## Rollback

1. In Vercel **Deployments**, promote a previous **Ready** production deployment, or run `vercel rollback <deployment-url>`.
2. Alternatively, revert the offending commit on `main` and push. Vercel will deploy the revert automatically.
3. Verify https://bonsai-x.vercel.app and `/downloads/bonsai-chrome.zip` after rollback.

The site uses small serverless functions for anonymous download counts and user-initiated reports. Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `REPORT_RATE_LIMIT_SALT`, and optional `GITHUB_TOKEN` in Vercel. Apply `supabase/schema.sql` once. Without Supabase the download still redirects and reports fall back to GitHub. Extension data remains in each user's local browser storage.

Canonical routes: `/`, `/download`, `/terms`, `/privacy`, and `/studio`. The build prerenders each route, writes `sitemap.xml`, `robots.txt`, and `llms.txt`, and produces `download-meta.json` from the packaged ZIP.

For a manual production deployment, run `vercel deploy --prod --verify`.
