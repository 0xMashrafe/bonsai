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

The site is static and has no backend or hosted user data to roll back. Extension data remains in each user's local browser storage.

For a manual production deployment, run `vercel deploy --prod --verify`.
