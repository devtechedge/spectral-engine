# Deployment Runbook — GitHub & Vercel

Spectral Engine is a zero-secret, self-contained Next.js 15 App Router application. No database, OAuth client, or API keys are required to run or deploy it.

## 1. Publish to GitHub

From the exported project root:

```bash
git init -b main
git add .
git commit -m "Release Spectral Engine 3D optical laboratory"
gh repo create devtechedge/spectral-engine --public --source=. --remote=origin --push
```

Once pushed, GitHub Actions (`.github/workflows/ci.yml`) automatically runs `lint`, `typecheck`, `test`, and `build` using `bun.lock` (`bun install --frozen-lockfile`).

## 2. Deploy to Vercel

### Option A — Import via Vercel Dashboard (recommended)

1. Go to Vercel → **Add New Project** → select `devtechedge/spectral-engine`.
2. Vercel auto-detects **Next.js** and **Bun** (`bun.lock`) and reads `/vercel.json`.
3. Confirm settings:
   - **Build Command:** `npm run build` (runs `node scripts/build.mjs`, forcing `NODE_ENV=production`)
   - **Output Directory:** default (`.next`)
   - **Environment Variables:** none required (optional: `NEXT_PUBLIC_SITE_URL` if attaching a custom domain)
4. Click **Deploy**.

### Option B — Deploy via Vercel CLI

```bash
npx vercel --prod
```

## 3. Post-Deploy Smoke Test Checklist

- `/` returns HTTP `200`, renders the Art Deco loading screen without hydration warnings, then initializes the 3D optical bench cleanly.
- `/icon.svg`, `/manifest.webmanifest`, `/robots.txt`, `/sitemap.xml`, and `/opengraph-image` all return HTTP `200`.
- `/this-route-does-not-exist` returns HTTP `404` with the custom Art Deco `Path Out of Focus` page.
- Response headers include `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and omit `X-Powered-By`.
- Deep link `/?mode=experiments&exp=C&mA=-135&mB=45` opens directly into solved Experiment C.
- Social link previews in Slack/X/LinkedIn display the 1200×630 Spectral Engine OpenGraph card.

## 4. Unused Starter Dependencies (Roadmap Note)

The following packages remain in `package.json` from the original project scaffold and are **not** imported at runtime by Spectral Engine:

- `@google/genai`
- `@hookform/resolvers`
- `motion`
- `firebase-tools` (`devDependencies`)

They can be pruned in a dedicated cleanup PR if you want a smaller install footprint on self-hosted CI runners.
